import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Globe,
  History,
  Home,
  ImagePlus,
  Layers,
  Menu,
  Palette,
  PlusCircle,
  Settings,
  Swords,
  User,
  X,
} from 'lucide-react';
import type {
  AppSettings,
  PageRoute,
  WheelData,
  WheelSlice,
  WinnerRecord,
} from './types/wheel';
import { getT } from './utils/i18n';
import { createDefaultWheels, QUICK_TEMPLATES } from './utils/presets';
import { DEFAULT_WHEEL_SETTINGS, DESIGN_PRESET_IDS, WHEEL_THEMES } from './utils/themes';
import { generateId, secureRandom, smartShuffle } from './utils/wheelMath';
import { removeDuplicates, sortItemsSmart } from './utils/smartParser';
import type { AssistantSuggestion } from './utils/smartAssistant';
import { loadBackupState, loadPersistedState } from './utils/storage';
import { loadWorkspaceFromIndexedDb, saveWorkspaceToIndexedDb } from './utils/indexedDb';
import {
  duplicateWheelItem,
  normalizeImportedWheels,
  saveWheelSnapshot,
  toggleWheelFavorite,
  updateWheelMetadata,
} from './utils/wheelsLibrary';
import { audioEngine } from './utils/audioEngine';
import { ParticleBackground } from './components/ParticleBackground';
import { WinnerModal } from './components/WinnerModal';
import { ImageCropModal } from './components/ImageCropModal';
import { SaveWheelModal } from './components/SaveWheelModal';
import { AccountModal } from './components/AccountModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SplashScreen } from './components/SplashScreen';
import { HomeView } from './components/pages/HomeView';
import { SpinWheelView } from './components/pages/SpinWheelView';
import { MyWheelsView } from './components/pages/MyWheelsView';
import { CreateWheelView } from './components/pages/CreateWheelView';
import { ImageWheelView } from './components/pages/ImageWheelView';
import { ChallengeView } from './components/pages/ChallengeView';
import { CustomizationView } from './components/pages/CustomizationView';
import { HistoryView } from './components/pages/HistoryView';
import { SettingsView } from './components/pages/SettingsView';

const DEFAULT_APP_SETTINGS: AppSettings = {
  language: 'ar',
  globalSoundEnabled: true,
  globalVolume: 0.8,
  reducedMotion: false,
  autoSave: true,
};

function getInitialRoute(): PageRoute {
  if (typeof window === 'undefined') return 'spin';
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') return 'spin';
  return 'home';
}

export default function App() {
  const initialSaved = useMemo(() => loadPersistedState(), []);
  const [wheels, setWheels] = useState<WheelData[]>(() =>
    initialSaved?.wheels?.length ? initialSaved.wheels : createDefaultWheels()
  );
  const [activeWheelId, setActiveWheelId] = useState<string>(() =>
    initialSaved?.activeWheelId && initialSaved.wheels.some((w) => w.id === initialSaved.activeWheelId)
      ? initialSaved.activeWheelId
      : initialSaved?.wheels?.[0]?.id ?? createDefaultWheels()[0].id
  );
  const [appSettings, setAppSettings] = useState<AppSettings>(() =>
    initialSaved?.appSettings ? { ...DEFAULT_APP_SETTINGS, ...initialSaved.appSettings } : DEFAULT_APP_SETTINGS
  );

  const [route, setRoute] = useState<PageRoute>(getInitialRoute);
  const [spinInitialTab, setSpinInitialTab] = useState<'list' | 'paste'>('list');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [undoStack, setUndoStack] = useState<WheelSlice[][]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Winner & Crop modals
  const [winnerState, setWinnerState] = useState<{
    open: boolean;
    slice: WheelSlice | null;
    color: string;
    roundNumber: number;
    wheelId: string;
    wheelName: string;
  }>({
    open: false,
    slice: null,
    color: '#F59E0B',
    roundNumber: 0,
    wheelId: '',
    wheelName: '',
  });
  const [cropSlice, setCropSlice] = useState<WheelSlice | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const idbHydratedRef = useRef(false);

  const activeWheel = useMemo(
    () => wheels.find((w) => w.id === activeWheelId) ?? wheels[0],
    [wheels, activeWheelId]
  );
  const theme = WHEEL_THEMES[activeWheel.settings.themeId] ?? WHEEL_THEMES.rainbow;
  const t = getT(appSettings.language);
  const hasBackup = useMemo(() => Boolean(loadBackupState()), [wheels]);

  // Sync HTML dir & lang dynamically with zero reload
  useEffect(() => {
    document.documentElement.lang = appSettings.language;
    document.documentElement.dir = appSettings.language === 'ar' ? 'rtl' : 'ltr';
  }, [appSettings.language]);

  // Hydrate full wheel records (including large multi-image wheels) from IndexedDB on boot
  useEffect(() => {
    let active = true;
    loadWorkspaceFromIndexedDb()
      .then((saved) => {
        if (!active) return;
        idbHydratedRef.current = true;
        if (saved?.wheels?.length) {
          setWheels(saved.wheels);
          if (saved.activeWheelId && saved.wheels.some((w) => w.id === saved.activeWheelId)) {
            setActiveWheelId(saved.activeWheelId);
          } else {
            setActiveWheelId(saved.wheels[0].id);
          }
          if (saved.appSettings) {
            setAppSettings({ ...DEFAULT_APP_SETTINGS, ...saved.appSettings });
          }
        }
      })
      .catch(() => {
        idbHydratedRef.current = true;
      });
    return () => {
      active = false;
    };
  }, []);

  // Auto-save to IndexedDB (+ lightweight localStorage mirror & backup)
  useEffect(() => {
    if (!appSettings.autoSave || !idbHydratedRef.current) return;
    const handle = window.setTimeout(() => {
      void saveWorkspaceToIndexedDb({
        wheels,
        activeWheelId,
        appSettings,
        savedAt: Date.now(),
      });
    }, 220);
    return () => window.clearTimeout(handle);
  }, [wheels, activeWheelId, appSettings]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  };

  const mutateActiveWheel = (updater: (wheel: WheelData) => WheelData, recordUndo = false) => {
    setWheels((prev) =>
      prev.map((w) => {
        if (w.id !== activeWheel.id) return w;
        if (recordUndo) {
          setUndoStack((stack) => [...stack.slice(-19), w.slices]);
        }
        return { ...updater(w), updatedAt: Date.now() };
      })
    );
  };

  const handleUndo = () => {
    setUndoStack((stack) => {
      if (stack.length === 0) return stack;
      const previousSlices = stack[stack.length - 1];
      setWheels((prev) =>
        prev.map((w) =>
          w.id === activeWheel.id ? { ...w, slices: previousSlices, updatedAt: Date.now() } : w
        )
      );
      return stack.slice(0, -1);
    });
  };

  const handleSpinEnd = (
    winner: WheelSlice,
    winnerColor: string,
    _idx: number,
    isChallenge = false
  ) => {
    const nextRound = activeWheel.roundCounter + 1;
    const shouldEliminate = isChallenge && activeWheel.settings.autoEliminate;
    const record: WinnerRecord = {
      id: generateId('win'),
      wheelId: activeWheel.id,
      wheelName: activeWheel.name,
      sliceId: winner.id,
      label: winner.label,
      image: winner.image,
      color: winnerColor,
      roundNumber: nextRound,
      timestamp: Date.now(),
      eliminated: shouldEliminate,
      isChallengeWinner: isChallenge,
    };

    mutateActiveWheel((w) => ({
      ...w,
      roundCounter: nextRound,
      history: [record, ...w.history].slice(0, 200),
      slices: shouldEliminate
        ? w.slices.map((s) => (s.id === winner.id ? { ...s, eliminated: true } : s))
        : w.slices,
    }));

    if (!isChallenge || !activeWheel.settings.autoAdvanceChallenge) {
      setWinnerState({
        open: true,
        slice: winner,
        color: winnerColor,
        roundNumber: nextRound,
        wheelId: activeWheel.id,
        wheelName: activeWheel.name,
      });
    }
  };

  const handleEliminateSlice = (sliceId: string) => {
    mutateActiveWheel(
      (w) => ({
        ...w,
        slices: w.slices.map((s) => (s.id === sliceId ? { ...s, eliminated: true } : s)),
        history: w.history.map((h, idx) => (idx === 0 && h.sliceId === sliceId ? { ...h, eliminated: true } : h)),
      }),
      true
    );
    if (appSettings.globalSoundEnabled && activeWheel.settings.soundEnabled) {
      audioEngine.playEliminate(appSettings.globalVolume * activeWheel.settings.soundVolume);
    }
    setWinnerState((prev) => ({ ...prev, open: false }));
  };

  const handleKeepWinner = () => {
    if (winnerState.slice) {
      mutateActiveWheel((w) => ({
        ...w,
        slices: w.slices.map((s) =>
          s.id === winnerState.slice?.id ? { ...s, eliminated: false } : s
        ),
        history: w.history.map((h, idx) =>
          idx === 0 && h.sliceId === winnerState.slice?.id ? { ...h, eliminated: false } : h
        ),
      }));
    }
    setWinnerState((prev) => ({ ...prev, open: false }));
  };

  const handleApplyPresetTemplate = (templateId: string) => {
    const tpl = QUICK_TEMPLATES.find((q) => q.id === templateId);
    if (!tpl) return;
    const labels = appSettings.language === 'ar' ? tpl.itemsAr : tpl.itemsEn;
    const now = Date.now();
    const newWheel: WheelData = {
      id: generateId('wheel'),
      name: appSettings.language === 'ar' ? tpl.nameAr : tpl.nameEn,
      description: appSettings.language === 'ar' ? tpl.descAr : tpl.descEn,
      slices: labels.map((label, idx) => ({
        id: generateId('sl'),
        label,
        weight: 1,
        color: tpl.colors?.[idx],
        showLabelWithImage: true,
        eliminated: false,
      })),
      settings: {
        ...DEFAULT_WHEEL_SETTINGS,
        themeId: tpl.themeId,
      },
      history: [],
      roundCounter: 0,
      createdAt: now,
      updatedAt: now,
    };
    setWheels((prev) => [newWheel, ...prev]);
    setActiveWheelId(newWheel.id);
    setUndoStack([]);
    setSpinInitialTab('list');
    setRoute(tpl.openRoute ?? 'spin');
    showToast(newWheel.name);
  };

  const handleRandomDesign = () => {
    const candidates = DESIGN_PRESET_IDS.filter((id) => id !== activeWheel.settings.themeId);
    const picked = candidates[Math.floor(secureRandom() * candidates.length)] ?? 'rainbow';
    mutateActiveWheel((w) => ({
      ...w,
      settings: { ...w.settings, themeId: picked },
    }));
    const pal = WHEEL_THEMES[picked];
    showToast(appSettings.language === 'ar' ? pal.nameAr : pal.nameEn);
  };

  const handleApplyAssistantSuggestion = (sug: AssistantSuggestion) => {
    if (!sug.patch) return;
    if (sug.patch.deduplicate) {
      mutateActiveWheel((w) => {
        const cleanLabels = removeDuplicates(w.slices.map((s) => s.label));
        const pool = [...w.slices];
        const nextSlices = cleanLabels
          .map((lbl) => {
            const idx = pool.findIndex((p) => p.label.trim().toLowerCase() === lbl.toLowerCase());
            if (idx < 0) return null;
            return pool.splice(idx, 1)[0];
          })
          .filter(Boolean) as WheelSlice[];
        return { ...w, slices: nextSlices };
      }, true);
    }
    if (
      sug.patch.themeId ||
      sug.patch.fontSizeScale !== undefined ||
      sug.patch.imageOnlyMode !== undefined
    ) {
      mutateActiveWheel((w) => ({
        ...w,
        settings: {
          ...w.settings,
          ...(sug.patch?.themeId ? { themeId: sug.patch.themeId } : {}),
          ...(sug.patch?.fontSizeScale !== undefined ? { fontSizeScale: sug.patch.fontSizeScale } : {}),
          ...(sug.patch?.imageOnlyMode !== undefined ? { imageOnlyMode: sug.patch.imageOnlyMode } : {}),
        },
      }));
    }
    showToast(sug.actionLabel || t.common.apply);
  };

  const navItems: { id: PageRoute; icon: typeof Home }[] = [
    { id: 'home', icon: Home },
    { id: 'spin', icon: Compass },
    { id: 'wheels', icon: Layers },
    { id: 'create', icon: PlusCircle },
    { id: 'images', icon: ImagePlus },
    { id: 'challenge', icon: Swords },
    { id: 'customize', icon: Palette },
    { id: 'history', icon: History },
    { id: 'settings', icon: Settings },
  ];

  const handleNavigate = (target: PageRoute) => {
    setRoute(target);
    setMobileMenuOpen(false);
  };

  return (
    <div className="relative min-h-screen text-slate-100">
      <SplashScreen lang={appSettings.language} reducedMotion={appSettings.reducedMotion} />
      <ParticleBackground
        theme={theme}
        style={activeWheel.settings.backgroundStyle}
        reducedMotion={appSettings.reducedMotion}
      />

      {/* Desktop Top Header (Clean & Compact) */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#07090f]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            <span
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-950 shadow-md"
              style={{ backgroundColor: theme.accent }}
            >
              <Compass className="h-5 w-5" />
            </span>
            <span>{t.brand}</span>
          </button>

          {/* Desktop Quick Nav */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {navItems.slice(0, 7).map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'bg-white/12 text-white' : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" style={active ? { color: theme.accent } : undefined} />
                  <span>{t.nav[item.id]}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <PWAInstallButton
              lang={appSettings.language}
              variant="header"
              accentColor={theme.accent}
            />

            <button
              type="button"
              onClick={() => setAccountModalOpen(true)}
              data-testid="header-account-btn"
              aria-label={appSettings.language === 'ar' ? 'الحساب ووضع الضيف' : 'Account & Guest Mode'}
              className="flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-2.5 sm:px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <User className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden xl:inline">
                {appSettings.language === 'ar' ? 'ضيف' : 'Guest'}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setAppSettings((prev) => ({
                  ...prev,
                  language: prev.language === 'ar' ? 'en' : 'ar',
                }))
              }
              aria-label="Toggle language"
              data-testid="header-lang-toggle"
              className="flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] px-2.5 sm:px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/10 whitespace-nowrap"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{appSettings.language === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('history')}
              aria-label={t.nav.history}
              className={`hidden sm:flex rounded-xl p-2 transition-colors ${
                route === 'history' ? 'bg-white/12 text-white' : 'text-slate-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              <History className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('settings')}
              aria-label={t.nav.settings}
              className={`hidden sm:flex rounded-xl p-2 transition-colors ${
                route === 'settings' ? 'bg-white/12 text-white' : 'text-slate-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Menu"
              className="flex lg:hidden rounded-xl border border-white/12 bg-white/[0.05] p-2 text-slate-200"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-white/10 bg-[#090d18]/95 px-4 py-3 backdrop-blur-xl lg:hidden">
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold ${
                      active ? 'bg-white/15 text-white' : 'bg-white/[0.03] text-slate-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" style={active ? { color: theme.accent } : undefined} />
                    <span>{t.nav[item.id]}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 pt-3 border-t border-white/10">
              <PWAInstallButton
                lang={appSettings.language}
                variant="menu"
                accentColor={theme.accent}
              />
            </div>
          </div>
        )}
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-[1440px] px-4 pt-6 pb-20 sm:px-6 lg:pb-10">
        {route === 'home' && (
          <HomeView
            lang={appSettings.language}
            wheels={wheels}
            activeWheel={activeWheel}
            theme={theme}
            onNavigate={handleNavigate}
            onQuickStartText={() => {
              setSpinInitialTab('paste');
              setRoute('spin');
            }}
            onQuickStartImages={() => setRoute('images')}
            onSelectWheel={(id) => {
              setActiveWheelId(id);
              setUndoStack([]);
            }}
            onApplyPresetTemplate={handleApplyPresetTemplate}
            onApplyDesignTheme={(themeId) => {
              mutateActiveWheel((w) => ({
                ...w,
                settings: { ...w.settings, themeId },
              }));
              const pal = WHEEL_THEMES[themeId];
              showToast(appSettings.language === 'ar' ? pal.nameAr : pal.nameEn);
            }}
            onRandomDesign={handleRandomDesign}
          />
        )}

        {route === 'spin' && (
          <SpinWheelView
            lang={appSettings.language}
            wheel={activeWheel}
            theme={theme}
            globalSoundEnabled={appSettings.globalSoundEnabled}
            globalVolume={appSettings.globalVolume}
            canUndo={undoStack.length > 0}
            initialTab={spinInitialTab}
            onUndo={handleUndo}
            onSpinEnd={(slice, color, idx) => handleSpinEnd(slice, color, idx, false)}
            onAddSingleItem={(label) =>
              mutateActiveWheel(
                (w) => ({
                  ...w,
                  slices: [
                    ...w.slices,
                    { id: generateId('sl'), label, weight: 1, showLabelWithImage: true },
                  ],
                }),
                true
              )
            }
            onApplyBulkItems={(items, mode) => {
              const created: WheelSlice[] = items.map((label) => ({
                id: generateId('sl'),
                label,
                weight: 1,
                showLabelWithImage: true,
              }));
              mutateActiveWheel(
                (w) => ({
                  ...w,
                  slices: mode === 'replace' ? created : [...w.slices, ...created],
                }),
                true
              );
              showToast(`${items.length} ${t.common.items}`);
            }}
            onUpdateSlice={(sliceId, patch) =>
              mutateActiveWheel((w) => ({
                ...w,
                slices: w.slices.map((s) => (s.id === sliceId ? { ...s, ...patch } : s)),
              }))
            }
            onDeleteSlice={(sliceId) =>
              mutateActiveWheel(
                (w) => ({
                  ...w,
                  slices: w.slices.filter((s) => s.id !== sliceId),
                }),
                true
              )
            }
            onShuffle={() =>
              mutateActiveWheel((w) => ({ ...w, slices: smartShuffle(w.slices) }), true)
            }
            onSort={() =>
              mutateActiveWheel((w) => {
                const ordered = sortItemsSmart(
                  w.slices.map((s) => s.label),
                  appSettings.language
                );
                const pool = [...w.slices];
                const sortedSlices = ordered
                  .map((lbl) => {
                    const idx = pool.findIndex((p) => p.label === lbl);
                    if (idx < 0) return null;
                    return pool.splice(idx, 1)[0];
                  })
                  .filter(Boolean) as WheelSlice[];
                return { ...w, slices: [...sortedSlices, ...pool] };
              }, true)
            }
            onClearAll={() => mutateActiveWheel((w) => ({ ...w, slices: [] }), true)}
            onRestoreEliminated={() =>
              mutateActiveWheel((w) => ({
                ...w,
                slices: w.slices.map((s) => ({ ...s, eliminated: false })),
              }))
            }
            onUpdateSettings={(patch) =>
              mutateActiveWheel((w) => ({
                ...w,
                settings: { ...w.settings, ...patch },
              }))
            }
            onApplyAssistantSuggestion={handleApplyAssistantSuggestion}
            onOpenCropModal={(slice) => setCropSlice(slice)}
            onOpenSaveModal={() => setSaveModalOpen(true)}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'wheels' && (
          <MyWheelsView
            lang={appSettings.language}
            wheels={wheels}
            activeWheelId={activeWheel.id}
            theme={theme}
            onSelectWheel={(id) => {
              setActiveWheelId(id);
              setUndoStack([]);
            }}
            onDuplicateWheel={(id) => {
              const res = duplicateWheelItem(wheels, id);
              if (!res.copy) return;
              setWheels(res.wheels);
              showToast(t.common.duplicate);
            }}
            onToggleFavorite={(id) => {
              setWheels((prev) => toggleWheelFavorite(prev, id));
            }}
            onEditWheelMeta={(id, patch) => {
              setWheels((prev) => updateWheelMetadata(prev, id, patch));
              showToast(t.common.save);
            }}
            onDeleteWheel={(id) => {
              if (wheels.length <= 1) return;
              const remaining = wheels.filter((w) => w.id !== id);
              setWheels(remaining);
              if (activeWheelId === id) {
                setActiveWheelId(remaining[0].id);
                setUndoStack([]);
              }
              showToast(t.common.delete);
            }}
            onImportWheels={(imported) => {
              const normalized = normalizeImportedWheels(imported, DEFAULT_WHEEL_SETTINGS);
              if (normalized.length === 0) return;
              setWheels((prev) => [...normalized, ...prev]);
              showToast(`${normalized.length}`);
            }}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'create' && (
          <CreateWheelView
            lang={appSettings.language}
            onCreateWheel={(wheel) => {
              setWheels((prev) => [wheel, ...prev]);
              setActiveWheelId(wheel.id);
              setUndoStack([]);
              setRoute('spin');
            }}
          />
        )}

        {route === 'images' && (
          <ImageWheelView
            lang={appSettings.language}
            wheel={activeWheel}
            theme={theme}
            onAddSlices={(newSlices) =>
              mutateActiveWheel((w) => ({ ...w, slices: [...w.slices, ...newSlices] }), true)
            }
            onReorderSlices={(nextSlices) =>
              mutateActiveWheel((w) => ({ ...w, slices: nextSlices }), true)
            }
            onUpdateSettings={(patch) =>
              mutateActiveWheel((w) => ({ ...w, settings: { ...w.settings, ...patch } }))
            }
            onUpdateSlice={(sliceId, patch) =>
              mutateActiveWheel((w) => ({
                ...w,
                slices: w.slices.map((s) => (s.id === sliceId ? { ...s, ...patch } : s)),
              }))
            }
            onDeleteSlice={(sliceId) =>
              mutateActiveWheel(
                (w) => ({ ...w, slices: w.slices.filter((s) => s.id !== sliceId) }),
                true
              )
            }
            onOpenCropModal={(slice) => setCropSlice(slice)}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'challenge' && (
          <ChallengeView
            lang={appSettings.language}
            wheel={activeWheel}
            theme={theme}
            globalSoundEnabled={appSettings.globalSoundEnabled}
            globalVolume={appSettings.globalVolume}
            onUpdateSettings={(patch) =>
              mutateActiveWheel((w) => ({ ...w, settings: { ...w.settings, ...patch } }))
            }
            onChallengeSpinEnd={(slice, color, idx) => handleSpinEnd(slice, color, idx, true)}
            onRestoreSlice={(sliceId) =>
              mutateActiveWheel((w) => ({
                ...w,
                slices: w.slices.map((s) => (s.id === sliceId ? { ...s, eliminated: false } : s)),
              }))
            }
            onRestoreAll={() =>
              mutateActiveWheel((w) => ({
                ...w,
                slices: w.slices.map((s) => ({ ...s, eliminated: false })),
                history: w.history.filter((h) => !h.isChallengeWinner),
              }))
            }
          />
        )}

        {route === 'customize' && (
          <CustomizationView
            lang={appSettings.language}
            wheel={activeWheel}
            theme={theme}
            onUpdateSettings={(patch) =>
              mutateActiveWheel((w) => ({ ...w, settings: { ...w.settings, ...patch } }))
            }
            onUpdateSlice={(sliceId, patch) =>
              mutateActiveWheel((w) => ({
                ...w,
                slices: w.slices.map((s) => (s.id === sliceId ? { ...s, ...patch } : s)),
              }))
            }
            onResetSliceColors={() =>
              mutateActiveWheel((w) => ({
                ...w,
                slices: w.slices.map((s) => ({ ...s, color: undefined })),
              }))
            }
          />
        )}

        {route === 'history' && (
          <HistoryView
            lang={appSettings.language}
            wheels={wheels}
            activeWheel={activeWheel}
            onClearHistory={(scope) => {
              if (scope === 'current') {
                mutateActiveWheel((w) => ({ ...w, history: [] }));
              } else {
                setWheels((prev) => prev.map((w) => ({ ...w, history: [] })));
              }
            }}
          />
        )}

        {route === 'settings' && (
          <SettingsView
            appSettings={appSettings}
            wheels={wheels}
            hasBackup={hasBackup}
            onUpdateAppSettings={(patch) =>
              setAppSettings((prev) => ({ ...prev, ...patch }))
            }
            onRestoreBackup={() => {
              const backup = loadBackupState();
              if (!backup) return;
              setWheels(backup.wheels);
              setActiveWheelId(backup.activeWheelId);
              if (backup.appSettings) setAppSettings(backup.appSettings);
              showToast(t.common.restore);
            }}
            onImportAll={(importedWheels, importedSettings) => {
              setWheels(importedWheels);
              setActiveWheelId(importedWheels[0].id);
              if (importedSettings) setAppSettings({ ...DEFAULT_APP_SETTINGS, ...importedSettings });
              showToast(t.common.save);
            }}
            onResetFactory={() => {
              const fresh = createDefaultWheels();
              setWheels(fresh);
              setActiveWheelId(fresh[0].id);
              setUndoStack([]);
              showToast(t.common.reset);
            }}
            onOpenAccount={() => setAccountModalOpen(true)}
          />
        )}
      </main>

      {/* Mobile Compact Bottom Tab Bar (under 15% viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-around border-t border-white/10 bg-[#07090f]/92 backdrop-blur-xl lg:hidden"
      >
        {(
          [
            { id: 'home', icon: Home, shortEn: 'Home', shortAr: 'الرئيسية' },
            { id: 'spin', icon: Compass, shortEn: 'Spin', shortAr: 'العجلة' },
            { id: 'images', icon: ImagePlus, shortEn: 'Images', shortAr: 'الصور' },
            { id: 'challenge', icon: Swords, shortEn: 'Arena', shortAr: 'التحدي' },
            { id: 'customize', icon: Palette, shortEn: 'Style', shortAr: 'التخصيص' },
          ] as { id: PageRoute; icon: typeof Home; shortEn: string; shortAr: string }[]
        ).map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              aria-label={t.nav[item.id]}
              className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 text-[10px] font-semibold ${
                active ? 'text-white' : 'text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" style={active ? { color: theme.accent } : undefined} />
              <span className="whitespace-nowrap">
                {appSettings.language === 'ar' ? item.shortAr : item.shortEn}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Celebratory Winner Modal */}
      <WinnerModal
        open={winnerState.open}
        winner={winnerState.slice}
        winnerColor={winnerState.color}
        roundNumber={winnerState.roundNumber}
        wheelName={winnerState.wheelName}
        lang={appSettings.language}
        theme={theme}
        confettiEnabled={activeWheel.settings.confettiEnabled}
        autoEliminate={activeWheel.settings.autoEliminate}
        onClose={() => setWinnerState((prev) => ({ ...prev, open: false }))}
        onSpinAgain={() => {
          setWinnerState((prev) => ({ ...prev, open: false }));
          window.setTimeout(() => {
            const btn = document.querySelector<HTMLButtonElement>('[data-testid="primary-spin-btn"]');
            btn?.click();
          }, 180);
        }}
        onEliminate={handleEliminateSlice}
        onKeep={handleKeepWinner}
      />

      {/* Image Crop & Zoom Modal */}
      <ImageCropModal
        open={Boolean(cropSlice)}
        slice={cropSlice}
        lang={appSettings.language}
        onClose={() => setCropSlice(null)}
        onSave={(sliceId, patch) => {
          mutateActiveWheel((w) => ({
            ...w,
            slices: w.slices.map((s) => (s.id === sliceId ? { ...s, ...patch } : s)),
          }));
        }}
      />

      {/* Save Wheel Modal */}
      <SaveWheelModal
        open={saveModalOpen}
        wheel={activeWheel}
        lang={appSettings.language}
        accentColor={theme.accent}
        mode="save"
        onClose={() => setSaveModalOpen(false)}
        onConfirm={(input) => {
          const result = saveWheelSnapshot(wheels, activeWheel.id, input);
          if (!result) return;
          setWheels(result.wheels);
          setActiveWheelId(result.activeWheelId);
          showToast(
            appSettings.language === 'ar'
              ? `تم حفظ «${result.savedWheel.name}»`
              : `Saved “${result.savedWheel.name}”`
          );
        }}
      />

      {/* Guest Mode & Cloud Sync Status Modal */}
      <AccountModal
        open={accountModalOpen}
        lang={appSettings.language}
        wheels={wheels}
        appSettings={appSettings}
        accentColor={theme.accent}
        onClose={() => setAccountModalOpen(false)}
        onImportAll={(importedWheels, importedSettings) => {
          const normalized = normalizeImportedWheels(importedWheels, DEFAULT_WHEEL_SETTINGS);
          if (normalized.length === 0) return;
          setWheels(normalized);
          setActiveWheelId(normalized[0].id);
          if (importedSettings) setAppSettings({ ...DEFAULT_APP_SETTINGS, ...importedSettings });
          showToast(t.common.save);
        }}
        onNavigate={handleNavigate}
      />

      {/* Offline Status Indicator */}
      <OfflineIndicator lang={appSettings.language} />

      {/* Quiet Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-16 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-white/15 bg-slate-900/95 px-4 py-2 text-xs font-bold text-white shadow-xl backdrop-blur-md lg:bottom-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

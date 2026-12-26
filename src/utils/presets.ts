import type { WheelData, WheelSlice } from '../types/wheel';
import { DEFAULT_WHEEL_SETTINGS } from './themes';
import { generateId } from './wheelMath';

function makeSlices(labels: string[]): WheelSlice[] {
  return labels.map((label) => ({
    id: generateId('sl'),
    label,
    weight: 1,
    showLabelWithImage: true,
    eliminated: false,
  }));
}

export function createDefaultWheels(): WheelData[] {
  const now = Date.now();
  return [
    {
      id: 'wheel_fruits_elite',
      name: 'عجلة الفواكه الأسطورية',
      description: 'قائمة جاهزة لفاكهة الضوء، التنين، النار، الثلج والمزيد',
      slices: makeSlices([
        'فاكهة الضوء ✨',
        'فاكهة التنين 🐉',
        'فاكهة النار 🔥',
        'فاكهة الثلج ❄️',
        'فاكهة الظلام 🌑',
        'فاكهة البرق ⚡',
        'فاكهة البوذا 👑',
        'فاكهة العجين 🍩',
      ]),
      settings: {
        ...DEFAULT_WHEEL_SETTINGS,
        themeId: 'rainbow',
        pointerStyle: 'classic-gold',
        hubStyle: 'metallic-3d',
        backgroundStyle: 'particles',
        centerLabel: 'SPIN',
      },
      history: [],
      roundCounter: 0,
      createdAt: now - 3600000,
      updatedAt: now - 60000,
    },
    {
      id: 'wheel_names_24',
      name: 'عجلة الأسماء الكبرى (24)',
      description: 'توزيع متوازن لأعداد كبيرة من الأسماء العربية بوضوح عالٍ',
      slices: makeSlices([
        'عائشة',
        'ريم',
        'سارة',
        'نور',
        'ديما',
        'لمى',
        'هنا',
        'جود',
        'دانة',
        'ليان',
        'علا',
        'بتول',
        'آية',
        'ديار',
        'تولين',
        'رغد',
        'مريم',
        'أمل',
        'شهد',
        'حلا',
        'جنى',
        'ريناد',
        'تالا',
        'أريج',
      ]),
      settings: {
        ...DEFAULT_WHEEL_SETTINGS,
        themeId: 'galaxy',
        pointerStyle: 'diamond',
        hubStyle: 'obsidian-gold',
        fontSizeScale: 0.9,
        centerLabel: 'SPIN',
      },
      history: [],
      roundCounter: 0,
      createdAt: now - 7200000,
      updatedAt: now - 120000,
    },
    {
      id: 'wheel_challenges_ocean',
      name: 'عجلة التحديات والأحكام',
      description: 'مثالية للمسابقات والسهرة ووضع الإقصاء المتتابع',
      slices: makeSlices([
        'أولاً: يختار حكماً',
        'ثانياً: سؤال صراحة',
        'ثالثاً: تحدي السرعة',
        'إعادة التدوير',
        'اختيار عضو آخر',
        'تحدي بدون ضحك',
        'تقليد صوت مشهور',
        'امتياز الإعفاء',
      ]),
      settings: {
        ...DEFAULT_WHEEL_SETTINGS,
        themeId: 'ocean',
        pointerStyle: 'crown',
        hubStyle: 'glass-ring',
        autoEliminate: true,
        centerLabel: 'SPIN',
      },
      history: [],
      roundCounter: 0,
      createdAt: now - 10800000,
      updatedAt: now - 180000,
    },
    {
      id: 'wheel_luxury_giveaway',
      name: 'Luxury Prize Draw',
      description: 'Gold-accented giveaway wheel for live events and competitions',
      slices: makeSlices([
        'Grand Mystery Box',
        '$250 Gift Card',
        'Pro Headphones',
        'VIP Annual Pass',
        'Smart Watch',
        '50% Coupon',
        'Bonus Spin',
        'Mystery Hoodie',
      ]),
      settings: {
        ...DEFAULT_WHEEL_SETTINGS,
        themeId: 'luxury-gold',
        pointerStyle: 'classic-gold',
        hubStyle: 'obsidian-gold',
        backgroundStyle: 'aurora',
        centerLabel: 'SPIN',
      },
      history: [],
      roundCounter: 0,
      createdAt: now - 14400000,
      updatedAt: now - 240000,
    },
  ];
}

export interface WheelPresetTemplate {
  id: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  themeId:
    | 'luxury-gold'
    | 'neon'
    | 'rainbow'
    | 'galaxy'
    | 'cyberpunk'
    | 'ocean'
    | 'fire'
    | 'dark-red'
    | 'minimal'
    | 'dark-premium'
    | 'colorful-3d';
  openRoute?: 'spin' | 'images' | 'challenge';
  itemsAr: string[];
  itemsEn: string[];
  colors?: string[];
}

export const QUICK_TEMPLATES: WheelPresetTemplate[] = [
  {
    id: 'tpl_names',
    nameAr: 'عجلة أسماء',
    nameEn: 'Names Wheel',
    descAr: 'اختيار فائز عشوائي من قائمة الأسماء',
    descEn: 'Pick a random winner from a list of names',
    themeId: 'galaxy',
    itemsAr: ['أحمد', 'سارة', 'محمد', 'ريم', 'خالد', 'نور', 'ليان', 'عمر'],
    itemsEn: ['Ahmed', 'Sara', 'Liam', 'Maya', 'Omar', 'Noor', 'Alex', 'Elena'],
  },
  {
    id: 'tpl_fruits',
    nameAr: 'عجلة فواكه',
    nameEn: 'Fruits Wheel',
    descAr: 'فواكه القوة أو الفواكه المفضلة',
    descEn: 'Elemental fruits or favorite picks',
    themeId: 'fire',
    itemsAr: ['فاكهة الضوء', 'فاكهة التنين', 'فاكهة النار', 'فاكهة الثلج', 'فاكهة الظلام', 'فاكهة البرق', 'فاكهة العجين', 'فاكهة الفينكس'],
    itemsEn: ['Light Fruit', 'Dragon Fruit', 'Flame Fruit', 'Ice Fruit', 'Dark Fruit', 'Rumble Fruit', 'Dough Fruit', 'Phoenix Fruit'],
  },
  {
    id: 'tpl_games',
    nameAr: 'عجلة ألعاب',
    nameEn: 'Games Wheel',
    descAr: 'اختر لعبتك القادمة مع الأصدقاء',
    descEn: 'Decide the next game to play together',
    themeId: 'neon',
    itemsAr: ['ماينكرافت', 'روبلوكس', 'فورتنايت', 'فالورانت', 'فيفا', 'روكيت ليج', 'أمونج أس', 'كول أوف ديوتي'],
    itemsEn: ['Minecraft', 'Roblox', 'Fortnite', 'Valorant', 'EA FC', 'Rocket League', 'Among Us', 'Call of Duty'],
  },
  {
    id: 'tpl_challenges',
    nameAr: 'عجلة تحديات',
    nameEn: 'Challenges Wheel',
    descAr: 'تحديات وأحكام ممتعة للمسابقات',
    descEn: 'Fun dares and tasks for parties',
    themeId: 'cyberpunk',
    openRoute: 'challenge',
    itemsAr: ['بدون ضحك دقيقة', 'تقليد صوت مشهور', 'سؤال صراحة', 'تحدي السرعة', 'اختيار حكم لصديق', 'ارسم وأنت مغمض'],
    itemsEn: ['No laugh 60s', 'Voice impression', 'Truth question', 'Speed challenge', 'Pick a dare', 'Blindfold drawing'],
  },
  {
    id: 'tpl_colors',
    nameAr: 'عجلة ألوان',
    nameEn: 'Colors Wheel',
    descAr: 'اختيار لون للتحديات أو التصميم',
    descEn: 'Pick a vibrant color for games or art',
    themeId: 'colorful-3d',
    itemsAr: ['أحمر', 'أزرق', 'أخضر', 'أصفر', 'بنفسجي', 'برتقالي', 'وردي', 'فيروزي'],
    itemsEn: ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange', 'Pink', 'Teal'],
    colors: ['#EF4444', '#3B82F6', '#22C55E', '#EAB308', '#8B5CF6', '#F97316', '#EC4899', '#14B8A6'],
  },
  {
    id: 'tpl_numbers',
    nameAr: 'عجلة أرقام',
    nameEn: 'Numbers Wheel',
    descAr: 'أرقام جاهزة من 1 إلى 10 للسحوبات',
    descEn: 'Ready numbers 1 to 10 for quick draws',
    themeId: 'luxury-gold',
    itemsAr: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
    itemsEn: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
  },
  {
    id: 'tpl_questions',
    nameAr: 'عجلة أسئلة',
    nameEn: 'Questions Wheel',
    descAr: 'أسئلة تفاعلية للدردشة والفصول',
    descEn: 'Icebreakers and fun trivia prompts',
    themeId: 'ocean',
    itemsAr: ['ما هو هدفك القادم؟', 'أجمل سفر سافرته؟', 'فيلمك المفضل؟', 'أكلة لا تمل منها؟', 'موهبة تخفيها؟', 'ذكرى لا تُنسى؟'],
    itemsEn: ['Next big goal?', 'Best trip ever?', 'Favorite movie?', 'Go-to comfort food?', 'Hidden talent?', 'Unforgettable memory?'],
  },
  {
    id: 'tpl_images',
    nameAr: 'عجلة صور',
    nameEn: 'Images Wheel',
    descAr: 'الصق أو ارفع صورك مباشرة بالترتيب',
    descEn: 'Paste or upload multiple images in order',
    themeId: 'dark-premium',
    openRoute: 'images',
    itemsAr: ['الصورة الأولى', 'الصورة الثانية', 'الصورة الثالثة', 'الصورة الرابعة'],
    itemsEn: ['Image 1', 'Image 2', 'Image 3', 'Image 4'],
  },
  {
    id: 'tpl_decisions',
    nameAr: 'عجلة قرارات',
    nameEn: 'Decisions Wheel',
    descAr: 'احسم قرارك بسرعة: نعم أم لا',
    descEn: 'Fast yes, no, or try again answer',
    themeId: 'rainbow',
    itemsAr: ['نعم بالتأكيد', 'لا', 'ربما لاحقاً', 'أعد المحاولة', 'بكل سرور', 'تريّث قليلاً'],
    itemsEn: ['Definitely Yes', 'No', 'Maybe Later', 'Spin Again', 'Go For It', 'Wait & See'],
  },
  {
    id: 'tpl_random',
    nameAr: 'اختيار عشوائي',
    nameEn: 'Random Picker',
    descAr: 'قائمة مرنة لأي اختيار يومي سريع',
    descEn: 'Flexible starter wheel for anything',
    themeId: 'minimal',
    itemsAr: ['خيار 1', 'خيار 2', 'خيار 3', 'خيار 4', 'خيار 5', 'خيار 6'],
    itemsEn: ['Choice 1', 'Choice 2', 'Choice 3', 'Choice 4', 'Choice 5', 'Choice 6'],
  },
];

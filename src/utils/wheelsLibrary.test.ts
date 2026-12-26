import test from 'node:test';
import assert from 'node:assert/strict';
import type { WheelData } from '../types/wheel.ts';
import { DEFAULT_WHEEL_SETTINGS } from './themes.ts';
import {
  duplicateWheelItem,
  filterAndSortWheels,
  normalizeImportedWheels,
  saveWheelSnapshot,
  toggleWheelFavorite,
  updateWheelMetadata,
} from './wheelsLibrary.ts';

function makeWheel(id: string, name: string, updatedAt: number, favorite = false, labels = ['A', 'B']): WheelData {
  return {
    id,
    name,
    description: `desc for ${name}`,
    slices: labels.map((label, idx) => ({
      id: `${id}-s${idx}`,
      label,
      weight: 1,
      image: idx === 0 ? 'data:image/png;base64,AAA' : undefined,
    })),
    settings: { ...DEFAULT_WHEEL_SETTINGS },
    history: [],
    roundCounter: 0,
    favorite,
    createdAt: 100,
    updatedAt,
  };
}

test('filterAndSortWheels searches name, description, and slices and sorts favorites first', () => {
  const list = [
    makeWheel('w1', 'Fruits Wheel', 200, false, ['Apple', 'Mango']),
    makeWheel('w2', 'Team Draw', 100, true, ['Sara', 'Omar']),
    makeWheel('w3', 'Games Night', 300, false, ['Chess', 'Catan']),
  ];

  const favFirst = filterAndSortWheels(list, '', false, 'favorites');
  assert.deepEqual(
    favFirst.map((w) => w.id),
    ['w2', 'w3', 'w1']
  );

  const favOnly = filterAndSortWheels(list, '', true);
  assert.deepEqual(
    favOnly.map((w) => w.id),
    ['w2']
  );

  const bySlice = filterAndSortWheels(list, 'mango', false);
  assert.deepEqual(
    bySlice.map((w) => w.id),
    ['w1']
  );
});

test('saveWheelSnapshot updates metadata in place or creates a full copy preserving images and settings', () => {
  const list = [makeWheel('w1', 'Draft', 100, false, ['One', 'Two'])];

  const updated = saveWheelSnapshot(
    list,
    'w1',
    { name: 'Final Wheel', description: 'Saved desc', favorite: true, saveAsCopy: false },
    500
  );
  assert.ok(updated);
  assert.equal(updated.wheels.length, 1);
  assert.equal(updated.wheels[0].name, 'Final Wheel');
  assert.equal(updated.wheels[0].favorite, true);
  assert.equal(updated.wheels[0].isSaved, true);
  assert.equal(updated.wheels[0].updatedAt, 500);

  const copied = saveWheelSnapshot(
    updated.wheels,
    'w1',
    { name: 'Copy Wheel', favorite: false, saveAsCopy: true },
    600
  );
  assert.ok(copied);
  assert.equal(copied.wheels.length, 2);
  assert.notEqual(copied.activeWheelId, 'w1');
  assert.equal(copied.savedWheel.name, 'Copy Wheel');
  assert.equal(copied.savedWheel.slices[0].image, 'data:image/png;base64,AAA');
  assert.notEqual(copied.savedWheel.slices[0].id, 'w1-s0');
});

test('toggleWheelFavorite, updateWheelMetadata, and duplicateWheelItem work cleanly', () => {
  const list = [makeWheel('w1', 'Alpha', 100, false)];
  const toggled = toggleWheelFavorite(list, 'w1', 200);
  assert.equal(toggled[0].favorite, true);

  const edited = updateWheelMetadata(toggled, 'w1', { name: 'Beta', description: 'New' }, 300);
  assert.equal(edited[0].name, 'Beta');
  assert.equal(edited[0].description, 'New');
  assert.equal(edited[0].favorite, true);

  const dup = duplicateWheelItem(edited, 'w1', 400);
  assert.equal(dup.wheels.length, 2);
  assert.equal(dup.copy?.name, 'Beta (2)');
  assert.equal(dup.copy?.favorite, false);
});

test('normalizeImportedWheels filters invalid items and preserves favorites & images', () => {
  const raw = [
    null,
    { name: 'Bad' },
    {
      name: 'Good Wheel',
      favorite: true,
      slices: [{ label: 'X', image: 'data:image/webp;base64,XYZ', weight: 2 }],
      settings: { themeId: 'galaxy' },
    },
  ];
  const normalized = normalizeImportedWheels(raw, DEFAULT_WHEEL_SETTINGS, 999);
  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].favorite, true);
  assert.equal(normalized[0].settings.themeId, 'galaxy');
  assert.equal(normalized[0].slices[0].image, 'data:image/webp;base64,XYZ');
  assert.equal(normalized[0].slices[0].weight, 2);
});

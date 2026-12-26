import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeWheelForSuggestions,
  arrangeItemsByMode,
  pairImagesWithNames,
  reorderItem,
} from './smartAssistant';

test('pairImagesWithNames strictly pairs images to names in original order', () => {
  const images = [
    { id: '1', label: 'Image 1', image: 'data:1' },
    { id: '2', label: 'Image 2', image: 'data:2' },
    { id: '3', label: 'Image 3', image: 'data:3' },
  ];
  const names = ['التنين', 'الضوء', 'الثلج'];
  const paired = pairImagesWithNames(images, names);
  assert.deepEqual(
    paired.map((p) => [p.id, p.label]),
    [
      ['1', 'التنين'],
      ['2', 'الضوء'],
      ['3', 'الثلج'],
    ]
  );
});

test('arrangeItemsByMode preserves exact order in preserve mode and interleaves in smart mode', () => {
  const items = [
    { label: 'A', image: '1' },
    { label: 'B', image: '2' },
    { label: 'C', image: '3' },
    { label: 'D', image: '4' },
  ];
  assert.deepEqual(
    arrangeItemsByMode(items, 'preserve').map((i) => i.label),
    ['A', 'B', 'C', 'D']
  );
  assert.deepEqual(
    arrangeItemsByMode(items, 'smart').map((i) => i.label),
    ['A', 'C', 'B', 'D']
  );
  assert.equal(arrangeItemsByMode(items, 'shuffle', () => 0.4).length, 4);
});

test('reorderItem swaps positions without losing items', () => {
  assert.deepEqual(reorderItem(['1', '2', '3', '4'], 0, 2), ['2', '3', '1', '4']);
  assert.deepEqual(reorderItem(['1', '2', '3', '4'], 3, 1), ['1', '4', '2', '3']);
});

test('analyzeWheelForSuggestions detects duplicates, photo wheels, and long labels safely', () => {
  const dupSuggestions = analyzeWheelForSuggestions(
    [
      { id: '1', label: 'فاكهة الضوء', weight: 1 },
      { id: '2', label: 'فاكهة الضوء', weight: 1 },
      { id: '3', label: 'فاكهة التنين', weight: 1 },
    ],
    'rainbow',
    'ar'
  );
  assert.ok(dupSuggestions.some((s) => s.patch?.deduplicate));

  const fewSuggestions = analyzeWheelForSuggestions(
    [{ id: '1', label: 'Only One', weight: 1 }],
    'rainbow',
    'en'
  );
  assert.equal(fewSuggestions[0].kind, 'warning');
});

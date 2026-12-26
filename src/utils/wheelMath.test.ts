import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTargetRotation,
  computeSliceArcs,
  getWinnerIndexAtRotation,
  pickMultipleWinners,
  pickWinnerIndex,
  smartShuffle,
  wheelEaseCurve,
} from './wheelMath';
import { parseSmartList, removeDuplicates, sortItemsSmart } from './smartParser';
import type { WheelSlice } from '../types/wheel';

function slicesOf(items: { label: string; weight?: number }[]): WheelSlice[] {
  return items.map((it, i) => ({
    id: `s${i}`,
    label: it.label,
    weight: it.weight ?? 1,
  }));
}

test('computeSliceArcs gives equal angles in equal mode and sums to 2*PI', () => {
  const slices = slicesOf([
    { label: 'A', weight: 10 },
    { label: 'B', weight: 1 },
    { label: 'C', weight: 1 },
    { label: 'D', weight: 1 },
  ]);
  const equalArcs = computeSliceArcs(slices, false);
  assert.equal(equalArcs.length, 4);
  for (const arc of equalArcs) {
    assert.ok(Math.abs(arc.probability - 0.25) < 1e-9);
    assert.ok(Math.abs(arc.sweep - Math.PI / 2) < 1e-9);
  }
  assert.ok(Math.abs(equalArcs[3].endAngle - Math.PI * 2) < 1e-9);
});

test('computeSliceArcs honors weights in weighted mode', () => {
  const slices = slicesOf([
    { label: 'Heavy', weight: 3 },
    { label: 'Light', weight: 1 },
  ]);
  const arcs = computeSliceArcs(slices, true);
  assert.ok(Math.abs(arcs[0].probability - 0.75) < 1e-9);
  assert.ok(Math.abs(arcs[1].probability - 0.25) < 1e-9);
  assert.equal(pickWinnerIndex(slices, true, 0.5), 0);
  assert.equal(pickWinnerIndex(slices, true, 0.8), 1);
});

test('calculateTargetRotation lands strictly beneath the 12 oclock pointer across many counts and start angles', () => {
  const counts = [2, 3, 6, 8, 12, 24, 50];
  for (const count of counts) {
    const slices = slicesOf(Array.from({ length: count }, (_, i) => ({ label: `Item ${i}`, weight: (i % 3) + 1 })));
    for (const weighted of [false, true]) {
      for (let winnerIdx = 0; winnerIdx < count; winnerIdx += Math.max(1, Math.floor(count / 6))) {
        const startRot = winnerIdx * 1.37;
        const targetRot = calculateTargetRotation(startRot, slices, weighted, winnerIdx, 6, 0.45);
        assert.ok(targetRot > startRot + Math.PI * 4, 'wheel must spin smoothly forward');
        const landedIdx = getWinnerIndexAtRotation(slices, weighted, targetRot);
        assert.equal(
          landedIdx,
          winnerIdx,
          `Expected winner ${winnerIdx} for count=${count}, weighted=${weighted}, got ${landedIdx}`
        );
      }
    }
  }
});

test('wheelEaseCurve is monotonic from 0 to 1', () => {
  assert.equal(wheelEaseCurve(0), 0);
  assert.equal(wheelEaseCurve(1), 1);
  let prev = 0;
  for (let i = 1; i <= 20; i++) {
    const val = wheelEaseCurve(i / 20);
    assert.ok(val >= prev, `curve decreased at ${i / 20}`);
    prev = val;
  }
});

test('smartShuffle preserves all items and pickMultipleWinners returns unique winners', () => {
  const slices = slicesOf(['A', 'B', 'C', 'D', 'E'].map((label) => ({ label })));
  const shuffled = smartShuffle(slices, () => 0.3);
  assert.equal(shuffled.length, 5);
  assert.deepEqual(
    shuffled.map((s) => s.label).sort(),
    ['A', 'B', 'C', 'D', 'E']
  );

  const winners = pickMultipleWinners(slices, 3, false, () => 0.25);
  assert.equal(winners.length, 3);
  const uniqueIds = new Set(winners.map((w) => w.id));
  assert.equal(uniqueIds.size, 3);
});

test('parseSmartList handles Arabic numbered lists, multi-word phrases, blank lines, and duplicates', () => {
  const raw = `
    1. فاكهة الضوء
    2. فاكهة التنين

    3) فاكهة النار
    • فاكهة الثلج
    4. فاكهة الضوء
  `;
  const result = parseSmartList(raw, 'auto');
  assert.deepEqual(result.items, [
    'فاكهة الضوء',
    'فاكهة التنين',
    'فاكهة النار',
    'فاكهة الثلج',
    'فاكهة الضوء',
  ]);
  assert.equal(result.duplicates.length, 1);
  assert.equal(result.duplicates[0].value, 'فاكهة الضوء');
  assert.equal(result.duplicates[0].count, 2);

  const deduped = parseSmartList(raw, 'auto', { deduplicate: true });
  assert.equal(deduped.items.length, 4);
});

test('parseSmartList handles Arabic commas, Excel tab pastes, and removes duplicates cleanly', () => {
  const arabicComma = 'الضوء، التنين، النار، الثلج';
  assert.deepEqual(parseSmartList(arabicComma, 'auto').items, ['الضوء', 'التنين', 'النار', 'الثلج']);

  const excelRows = 'Light Fruit\t1\nDragon Fruit\t2\nFlame Fruit\t3';
  assert.deepEqual(parseSmartList(excelRows, 'auto').items, ['Light Fruit', 'Dragon Fruit', 'Flame Fruit']);

  assert.deepEqual(removeDuplicates(['A', 'b', 'a', 'B', 'C']), ['A', 'b', 'C']);
  assert.equal(sortItemsSmart(['C', 'A', 'B'], 'en')[0], 'A');
});

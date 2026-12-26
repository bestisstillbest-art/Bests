import type { WheelSlice } from '../types/wheel';

export const TWO_PI = Math.PI * 2;
/** Top pointer sits at 12 o'clock (-90 deg = -PI/2 in canvas coordinates). */
export const POINTER_ANGLE = -Math.PI / 2;

export interface SliceArc {
  slice: WheelSlice;
  index: number;
  startAngle: number;
  endAngle: number;
  midAngle: number;
  sweep: number;
  probability: number;
}

export function normalizeAngle(angle: number): number {
  const mod = angle % TWO_PI;
  return mod < 0 ? mod + TWO_PI : mod;
}

/**
 * Cryptographically secure uniform random float in [0, 1).
 * Falls back to Math.random() only in environments without Web Crypto.
 */
export function secureRandom(): number {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return arr[0] / 4294967296;
  }
  return Math.random();
}

export function getActiveSlices(slices: WheelSlice[]): WheelSlice[] {
  return slices.filter((s) => !s.eliminated);
}

/**
 * Compute cumulative angular arcs in wheel-local coordinates starting at angle 0.
 * Equal mode gives every slice the exact same angular sweep; weighted mode scales by weight.
 */
export function computeSliceArcs(slices: WheelSlice[], weightedMode: boolean): SliceArc[] {
  if (slices.length === 0) return [];
  const weights = slices.map((s) =>
    weightedMode ? Math.max(0.1, Number.isFinite(s.weight) ? s.weight : 1) : 1
  );
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  if (totalWeight <= 0) return [];

  let cursor = 0;
  return slices.map((slice, index) => {
    const probability = weights[index] / totalWeight;
    const sweep = probability * TWO_PI;
    const startAngle = cursor;
    const endAngle = index === slices.length - 1 ? TWO_PI : cursor + sweep;
    cursor = endAngle;
    return {
      slice,
      index,
      startAngle,
      endAngle,
      midAngle: startAngle + (endAngle - startAngle) / 2,
      sweep: endAngle - startAngle,
      probability,
    };
  });
}

/**
 * Pick a winner index using a cryptographically secure random float in [0, 1).
 */
export function pickWinnerIndex(
  slices: WheelSlice[],
  weightedMode: boolean,
  rngValue: number = secureRandom()
): number {
  const arcs = computeSliceArcs(slices, weightedMode);
  if (arcs.length === 0) return -1;
  const clamped = Math.min(Math.max(rngValue, 0), 0.999999999);
  let cumulative = 0;
  for (let i = 0; i < arcs.length; i++) {
    cumulative += arcs[i].probability;
    if (clamped < cumulative) return i;
  }
  return arcs.length - 1;
}

/**
 * Given the wheel's current clockwise rotation (radians), return the slice index
 * currently positioned strictly beneath the 12 o'clock pointer.
 */
export function getWinnerIndexAtRotation(
  slices: WheelSlice[],
  weightedMode: boolean,
  rotation: number
): number {
  const arcs = computeSliceArcs(slices, weightedMode);
  if (arcs.length === 0) return -1;
  const localPointerAngle = normalizeAngle(POINTER_ANGLE - rotation);
  for (const arc of arcs) {
    if (localPointerAngle >= arc.startAngle && localPointerAngle < arc.endAngle) {
      return arc.index;
    }
  }
  return arcs.length - 1;
}

/**
 * Compute the exact final forward rotation angle that lands cleanly inside
 * winnerIndex beneath the top pointer (with an interior safety margin away from peg edges).
 */
export function calculateTargetRotation(
  currentRotation: number,
  slices: WheelSlice[],
  weightedMode: boolean,
  winnerIndex: number,
  revolutions: number,
  marginRng: number = secureRandom()
): number {
  const arcs = computeSliceArcs(slices, weightedMode);
  const arc = arcs[winnerIndex];
  if (!arc) return currentRotation;

  const safeMarginRatio = 0.14;
  const clampedRng = Math.min(Math.max(marginRng, 0), 1);
  const interiorOffset =
    arc.sweep * safeMarginRatio + clampedRng * arc.sweep * (1 - 2 * safeMarginRatio);
  const targetLocalAngle = arc.startAngle + interiorOffset;

  const desiredMod = normalizeAngle(POINTER_ANGLE - targetLocalAngle);
  const currentMod = normalizeAngle(currentRotation);
  let deltaMod = desiredMod - currentMod;
  if (deltaMod <= 0) deltaMod += TWO_PI;

  const safeRevs = Math.max(2, Math.floor(revolutions));
  return currentRotation + safeRevs * TWO_PI + deltaMod;
}

/**
 * Detect whether a rotation step crossed a slice boundary (peg).
 */
export function getSegmentBoundaryIndex(
  slices: WheelSlice[],
  weightedMode: boolean,
  rotation: number
): number {
  return getWinnerIndexAtRotation(slices, weightedMode, rotation);
}

/**
 * Smooth luxury wheel deceleration: gentle acceleration ramp up, long high-speed cruise,
 * realistic smooth cubic/quintic deceleration stop.
 */
export function wheelEaseCurve(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  // Blend slight ease-in at start with strong smooth ease-out deceleration
  const accelEnd = 0.12;
  if (t < accelEnd) {
    const u = t / accelEnd;
    return 0.06 * u * u;
  }
  const u = (t - accelEnd) / (1 - accelEnd);
  return 0.06 + 0.94 * (1 - Math.pow(1 - u, 4.2));
}

/**
 * Fisher-Yates shuffle backed by crypto RNG.
 */
export function smartShuffle<T>(items: T[], rngFn: () => number = secureRandom): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rngFn() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Pick multiple unique winners at once without mutating input array.
 */
export function pickMultipleWinners(
  slices: WheelSlice[],
  count: number,
  weightedMode: boolean,
  rngFn: () => number = secureRandom
): WheelSlice[] {
  const pool = [...slices];
  const winners: WheelSlice[] = [];
  const target = Math.min(Math.max(1, count), pool.length);
  for (let i = 0; i < target; i++) {
    const idx = pickWinnerIndex(pool, weightedMode, rngFn());
    if (idx < 0) break;
    winners.push(pool[idx]);
    pool.splice(idx, 1);
  }
  return winners;
}

export function generateId(prefix = 'id'): string {
  const rand = Math.floor(secureRandom() * 1e9).toString(36);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

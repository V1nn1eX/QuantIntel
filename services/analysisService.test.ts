import { calculateZScore, getStandardDeviation, calculatePearsonCorrelation, calculateRSI, detectCandlePatterns } from './analysisService.ts';
import type { Candle } from '../types.ts';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || "Assertion failed");
  }
}

function assertEquals(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message || "Assertion failed"}: expected ${expected}, but got ${actual}`);
  }
}

function assertCloseTo(actual, expected, precision, message) {
  if (Math.abs(actual - expected) > precision) {
    throw new Error(`${message || "Assertion failed"}: expected ${expected} (within ${precision}), but got ${actual}`);
  }
}

const tests = {
  'calculateZScore: returns 0 for history length < 5': () => {
    assertEquals(calculateZScore(10, [1, 2, 3, 4]), 0);
  },
  'calculateZScore: returns correct z-score for standard input': () => {
    const history = [8, 9, 10, 11, 12];
    const result = calculateZScore(12, history);
    assertCloseTo(result, 1.4142, 0.001);
  },
  'calculateZScore: returns 0 when std < 0.000001': () => {
    const history = [10, 10, 10, 10, 10];
    assertEquals(calculateZScore(10, history), 0);
    assertEquals(calculateZScore(12, history), 0);
  },
  'calculatePearsonCorrelation: returns 0 for n < 2': () => {
    assertEquals(calculatePearsonCorrelation([1], [1]), 0);
  },
  'calculatePearsonCorrelation: returns 1 for perfect positive correlation': () => {
    const result = calculatePearsonCorrelation([1, 2, 3], [2, 4, 6]);
    assertCloseTo(result, 1, 0.001);
  },
  'calculatePearsonCorrelation: handles division by zero': () => {
    assertEquals(calculatePearsonCorrelation([10, 10, 10], [1, 2, 3]), 0);
  },
  'calculateRSI: returns 50 for insufficient data': () => {
    assertEquals(calculateRSI([], 14), 50);
  },
  'calculateRSI: returns 100 for upward trend': () => {
    const candles = [
      { close: 10, open: 10, high: 10, low: 10 },
      { close: 11, open: 10, high: 11, low: 10 },
      { close: 12, open: 11, high: 12, low: 11 },
    ];
    assertEquals(calculateRSI(candles, 2), 100);
  },
  'detectCandlePatterns: returns empty for < 3 candles': () => {
    assert(detectCandlePatterns([]).length === 0);
  },
  'detectCandlePatterns: detects patterns': () => {
    const bullish = [
      { open: 10, close: 10, high: 10, low: 10 },
      { open: 10, close: 9, high: 10, low: 9 },
      { open: 8, close: 11, high: 11, low: 8 },
    ];
    const p1 = detectCandlePatterns(bullish);
    assert(p1.some(p => p.name === 'Bullish Engulfing'));

    const bearish = [
      { open: 10, close: 10, high: 10, low: 10 },
      { open: 9, close: 10, high: 10, low: 9 },
      { open: 11, close: 8, high: 11, low: 8 },
    ];
    const p2 = detectCandlePatterns(bearish);
    assert(p2.some(p => p.name === 'Bearish Engulfing'));
  }
};

let passed = 0;
let failed = 0;

for (const [name, fn] of Object.entries(tests)) {
  try {
    fn();
    console.log(`✅ ${name}`);
    passed++;
  } catch (err) {
    console.error(`❌ ${name}`);
    console.error(err.message);
    failed++;
  }
}

console.log(`\nTests finished: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);

import { describe, expect, test } from 'bun:test';
import { dismisses, swipeDirection } from './gestures';

describe('swipeDirection', () => {
  test('tirer vers la gauche avance, au-delà du seuil seulement', () => {
    expect(swipeDirection(-80, 70)).toBe(1);
    expect(swipeDirection(80, 70)).toBe(-1);
    expect(swipeDirection(-70, 70)).toBe(0);
  });
});

describe('dismisses', () => {
  test('long tiré ou coup sec ferment, un petit geste lent non', () => {
    expect(dismisses(100, 900)).toBe(true);
    expect(dismisses(40, 50)).toBe(true);
    expect(dismisses(40, 900)).toBe(false);
  });
});

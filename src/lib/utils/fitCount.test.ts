import { expect, test } from 'bun:test';
import { fitCount } from './fitCount';

test('tout tient : la place du bouton « Plus » n’est pas réservée', () => {
  expect(fitCount([50, 50], 100, 40)).toBe(2);
});

test('« Plus » gardé ou débordement : sa place est réservée', () => {
  expect(fitCount([50, 50], 100, 40, true)).toBe(1);
  expect(fitCount([50, 50, 50], 140, 40)).toBe(2);
});

test('un élément reste toujours visible', () => {
  expect(fitCount([50, 50], 10, 40)).toBe(1);
  expect(fitCount([], 10, 40)).toBe(0);
});

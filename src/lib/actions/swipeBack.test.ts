import { describe, expect, test } from 'bun:test';
import { backGesture } from './swipeBack';

describe('backGesture', () => {
  test('attend un geste franc avant de trancher', () => {
    expect(backGesture(4, 6)).toBeNull();
  });

  test('vers la droite, c\'est un retour', () => {
    expect(backGesture(40, 6)).toBe('back');
  });

  test('vers la gauche ou à la verticale, le geste n\'est pas pour nous', () => {
    expect(backGesture(-40, 6)).toBe('other');
    expect(backGesture(8, 60)).toBe('other');
  });
});

import { describe, expect, test } from 'bun:test';
import { hexToHsv, hsvToHex, normalizeHex } from './color.js';

describe('couleurs', () => {
  test('normalizeHex accepte 3 ou 6 chiffres, avec ou sans #', () => {
    expect(normalizeHex('#ABC')).toBe('#aabbcc');
    expect(normalizeHex('5865F2')).toBe('#5865f2');
    expect(normalizeHex(' #5865f2 ')).toBe('#5865f2');
    expect(normalizeHex('#12')).toBeNull();
    expect(normalizeHex('zzzzzz')).toBeNull();
    expect(normalizeHex('')).toBeNull();
  });

  test('aller-retour hex → hsv → hex sans perte', () => {
    for (const hex of ['#5865f2', '#ed4245', '#57f287', '#000000', '#ffffff', '#949ba4', '#0b0d12']) {
      expect(hsvToHex(hexToHsv(hex))).toBe(hex);
    }
  });

  test('valeurs connues', () => {
    expect(hexToHsv('#ff0000')).toEqual({ h: 0, s: 1, v: 1 });
    expect(hexToHsv('#00ff00').h).toBe(120);
    expect(hsvToHex({ h: 240, s: 1, v: 1 })).toBe('#0000ff');
  });
});

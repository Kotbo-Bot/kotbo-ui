import { describe, expect, it } from 'bun:test';
import { nextDetent, sheetClaims } from './sheetMagnet';

describe('nextDetent', () => {
  it('reste au cran le plus proche sans vitesse', () => {
    expect(nextDetent(800, 0, 800, 500)).toBe('full');
    expect(nextDetent(520, 0, 800, 500)).toBe('half');
    expect(nextDetent(10, 0, 800, 500)).toBe('closed');
  });

  it('un coup sec vers le bas descend d’un cran, vers le haut monte', () => {
    expect(nextDetent(800, 1.5, 800, 500)).toBe('half');
    expect(nextDetent(500, 1.5, 800, 500)).toBe('closed');
    expect(nextDetent(500, -1.5, 800, 500)).toBe('full');
  });
});

describe('sheetClaims', () => {
  it('laisse les gestes horizontaux au contenu', () => {
    expect(sheetClaims('half', 40, 10, true, false)).toBe(false);
  });

  it('prend toujours le geste depuis la poignée ou à mi-hauteur', () => {
    expect(sheetClaims('full', 0, -30, true, false)).toBe(true);
    expect(sheetClaims('half', 0, -30, false, true)).toBe(true);
  });

  it('en plein, ne prend que le tiré vers le bas sur un contenu non défilé', () => {
    expect(sheetClaims('full', 0, 30, false, false)).toBe(true);
    expect(sheetClaims('full', 0, 30, false, true)).toBe(false);
    expect(sheetClaims('full', 0, -30, false, false)).toBe(false);
  });
});

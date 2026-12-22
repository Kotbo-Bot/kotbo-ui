import { describe, expect, test } from 'bun:test';
import { cellState, clampDate, dayDiff, defaultPresets, isOutOfBounds, monthCells, orderRange, rangeDayCount, yearsPage } from './dateRange.js';

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);

describe('cases d’un mois', () => {
  test('décembre 2026 commence un mardi : 1 vide en semaine lundi, 2 en semaine dimanche', () => {
    expect(monthCells(2026, 11, 1).filter((c) => c === null)).toHaveLength(1);
    expect(monthCells(2026, 11, 0).filter((c) => c === null)).toHaveLength(2);
    expect(monthCells(2026, 11, 1)).toHaveLength(1 + 31);
  });

  test('février d’une année bissextile compte 29 jours', () => {
    expect(monthCells(2028, 1, 1).filter(Boolean)).toHaveLength(29);
  });

  test('un mois commençant le premier jour de la semaine n’a pas de vide', () => {
    expect(monthCells(2026, 5, 1)[0]).toEqual(d(2026, 6, 1));
  });
});

describe('plage', () => {
  test('inversion automatique si la fin précède le début', () => {
    expect(orderRange(d(2026, 12, 20), d(2026, 12, 10))).toEqual({ from: d(2026, 12, 10), to: d(2026, 12, 20) });
  });

  test('nombre de jours bornes comprises, y compris au changement d’heure', () => {
    expect(rangeDayCount(d(2026, 12, 1), d(2026, 12, 1))).toBe(1);
    expect(rangeDayCount(d(2026, 3, 28), d(2026, 3, 30))).toBe(3);
    expect(dayDiff(d(2026, 10, 24), d(2026, 10, 26))).toBe(2);
  });

  test('bornes min et max', () => {
    const min = d(2026, 12, 5);
    const max = d(2026, 12, 20);
    expect(clampDate(d(2026, 12, 1), min, max)).toEqual(min);
    expect(clampDate(d(2026, 12, 31), min, max)).toEqual(max);
    expect(clampDate(d(2026, 12, 10), min, max)).toEqual(d(2026, 12, 10));
    expect(isOutOfBounds(d(2026, 12, 4), min, max)).toBe(true);
    expect(isOutOfBounds(d(2026, 12, 5), min, max)).toBe(false);
    expect(isOutOfBounds(d(2026, 12, 21), min, max)).toBe(true);
  });

  test('années par pages de 12', () => {
    expect(yearsPage(2026)).toHaveLength(12);
    expect(yearsPage(2026)).toContain(2026);
    expect(yearsPage(2026)[0] % 12).toBe(0);
  });
});

describe('état des cases', () => {
  test('plage complète : extrémités, intermédiaires, hors plage', () => {
    const from = d(2026, 12, 10);
    const to = d(2026, 12, 14);
    expect(cellState(d(2026, 12, 10), from, to)).toBe('start');
    expect(cellState(d(2026, 12, 12), from, to)).toBe('mid');
    expect(cellState(d(2026, 12, 14), from, to)).toBe('end');
    expect(cellState(d(2026, 12, 15), from, to)).toBeNull();
  });

  test('un seul jour choisi est une pastille seule', () => {
    expect(cellState(d(2026, 12, 10), d(2026, 12, 10), d(2026, 12, 10))).toBe('single');
    expect(cellState(d(2026, 12, 10), d(2026, 12, 10), null)).toBe('single');
  });

  test('aperçu au survol, même vers l’arrière', () => {
    const from = d(2026, 12, 10);
    expect(cellState(d(2026, 12, 11), from, null, d(2026, 12, 6))).toBeNull();
    expect(cellState(d(2026, 12, 7), from, null, d(2026, 12, 6))).toBe('mid');
    expect(cellState(d(2026, 12, 6), from, null, d(2026, 12, 6))).toBe('start');
    expect(cellState(d(2026, 12, 10), from, null, d(2026, 12, 6))).toBe('end');
  });

  test('sans début, aucune case n’est marquée', () => {
    expect(cellState(d(2026, 12, 10), null, null)).toBeNull();
  });
});

describe('raccourcis par défaut', () => {
  const labels = { today: 'a', yesterday: 'b', last7: 'c', last30: 'd', thisMonth: 'e', lastMonth: 'f' };
  const presets = defaultPresets(labels, () => new Date(2026, 11, 22, 15, 30));
  const get = (i: number) => presets[i].range();

  test('six raccourcis dans l’ordre', () => {
    expect(presets.map((p) => p.label)).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });

  test('aujourd’hui, hier, 7 et 30 derniers jours', () => {
    expect(get(0)).toEqual({ from: d(2026, 12, 22), to: d(2026, 12, 22) });
    expect(get(1)).toEqual({ from: d(2026, 12, 21), to: d(2026, 12, 21) });
    expect(get(2)).toEqual({ from: d(2026, 12, 16), to: d(2026, 12, 22) });
    expect(get(3)).toEqual({ from: d(2026, 11, 23), to: d(2026, 12, 22) });
  });

  test('ce mois-ci et mois dernier (dont changement d’année)', () => {
    expect(get(4)).toEqual({ from: d(2026, 12, 1), to: d(2026, 12, 22) });
    expect(get(5)).toEqual({ from: d(2026, 11, 1), to: d(2026, 11, 30) });
    const jan = defaultPresets(labels, () => new Date(2027, 0, 5))[5].range();
    expect(jan).toEqual({ from: d(2026, 12, 1), to: d(2026, 12, 31) });
  });
});

import { describe, expect, test } from 'bun:test';
import {
  addTab,
  filterNavItems,
  localStorageTabsStorage,
  moveTab,
  removeTab,
  resolveTabs,
  sanitizeTabIds,
} from './mobileTabs';

const items = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id }));

describe('sanitizeTabIds', () => {
  test('dédoublonne, rogne, limite et ignore le non-texte', () => {
    expect(sanitizeTabIds([' a ', 'a', '', 3, 'b', 'c', 'd', 'e'])).toEqual(['a', 'b', 'c', 'd']);
    expect(sanitizeTabIds('nope')).toEqual([]);
    expect(sanitizeTabIds(['a', 'b', 'c'], 2)).toEqual(['a', 'b']);
  });
});

describe('resolveTabs', () => {
  test('utilise le choix, en écartant les entrées inaccessibles', () => {
    expect(resolveTabs(items, ['c', 'zzz', 'a'], ['b']).map((i) => i.id)).toEqual(['c', 'a']);
  });
  test('retombe sur les défauts puis complète avec les autres', () => {
    expect(resolveTabs(items, null, ['d', 'x', 'b']).map((i) => i.id)).toEqual(['d', 'b', 'a', 'c']);
    expect(resolveTabs(items, ['zzz'], ['e']).map((i) => i.id)[0]).toBe('e');
  });
  test('respecte le nombre d’emplacements', () => {
    expect(resolveTabs(items, null, [], 2)).toHaveLength(2);
  });
});

describe('édition', () => {
  test('moveTab échange et ignore les bords', () => {
    expect(moveTab(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
    expect(moveTab(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
    expect(moveTab(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
  });
  test('removeTab garde au moins un onglet', () => {
    expect(removeTab(['a', 'b'], 'a')).toEqual(['b']);
    expect(removeTab(['a'], 'a')).toEqual(['a']);
  });
  test('addTab refuse si plein ou déjà présent', () => {
    expect(addTab(['a'], 'b')).toEqual(['a', 'b']);
    expect(addTab(['a'], 'a')).toEqual(['a']);
    expect(addTab(['a', 'b'], 'c', 2)).toEqual(['a', 'b']);
  });
});

describe('filterNavItems', () => {
  const nav = [
    { label: 'Sécurité', keywords: ['ban'] },
    { label: 'Membres' },
  ];
  test('ignore accents et casse, cherche dans les mots-clés', () => {
    expect(filterNavItems(nav, 'secu')).toHaveLength(1);
    expect(filterNavItems(nav, 'BAN')).toHaveLength(1);
    expect(filterNavItems(nav, '  ')).toEqual([]);
  });
});

describe('localStorageTabsStorage', () => {
  test('ne plante pas sans localStorage', () => {
    const storage = localStorageTabsStorage('k');
    expect(storage.load()).toBeNull();
    expect(() => storage.save(['a'])).not.toThrow();
  });
  test('aller-retour avec un stockage simulé', () => {
    const data = new Map<string, string>();
    (globalThis as any).localStorage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    };
    const storage = localStorageTabsStorage('k');
    storage.save(['a', 'b']);
    expect(storage.load()).toEqual(['a', 'b']);
    storage.save(null);
    expect(storage.load()).toBeNull();
    delete (globalThis as any).localStorage;
  });
});

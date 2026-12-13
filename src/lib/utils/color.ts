export type Hsv = { h: number; s: number; v: number };

/** Normalise `#abc`, `abc`, `#aabbcc` en `#aabbcc` (minuscules) ; `null` si invalide. */
export function normalizeHex(input: string | null | undefined): string | null {
  if (!input) return null;
  let c = input.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(c)) c = [...c].map((x) => x + x).join('');
  return /^[0-9a-f]{6}$/i.test(c) ? `#${c.toLowerCase()}` : null;
}

/** h en degrés [0,360), s et v dans [0,1]. */
export function hexToHsv(hex: string): Hsv {
  const n = normalizeHex(hex) ?? '#000000';
  const r = parseInt(n.slice(1, 3), 16) / 255;
  const g = parseInt(n.slice(3, 5), 16) / 255;
  const b = parseInt(n.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}

export function hsvToHex({ h, s, v }: Hsv): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return '#' + [f(5), f(3), f(1)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
}

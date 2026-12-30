/**
 * Nombre d'éléments qui tiennent sur la ligne ; les suivants vont sous « Plus ».
 * `keepMore` : le bouton « Plus » reste même si tout tient. Au moins un élément reste visible.
 */
export function fitCount(widths: number[], available: number, moreWidth: number, keepMore = false): number {
  const total = widths.reduce((sum, width) => sum + width, 0);
  if (total + (keepMore ? moreWidth : 0) <= available) return widths.length;
  let used = moreWidth;
  let count = 0;
  while (count < widths.length && used + widths[count] <= available) used += widths[count++];
  return Math.max(count, Math.min(1, widths.length));
}

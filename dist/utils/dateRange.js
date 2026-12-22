/** Utilitaires purs du DateRangePicker (aucune dépendance Svelte ni DOM). Jours en heure locale. */
export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const isSameDay = (a, b) => !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
/** Jours entiers entre deux dates (insensible aux changements d'heure). */
export function dayDiff(a, b) {
    return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
}
/** Nombre de jours d'une plage, bornes comprises. */
export const rangeDayCount = (from, to) => Math.abs(dayDiff(from, to)) + 1;
/** Remet deux jours dans l'ordre chronologique (inversion automatique). */
export function orderRange(a, b) {
    return dayDiff(a, b) < 0 ? { from: startOfDay(b), to: startOfDay(a) } : { from: startOfDay(a), to: startOfDay(b) };
}
export function clampDate(d, min, max) {
    let out = startOfDay(d);
    if (min && dayDiff(startOfDay(min), out) < 0)
        out = startOfDay(min);
    if (max && dayDiff(out, startOfDay(max)) < 0)
        out = startOfDay(max);
    return out;
}
export const isOutOfBounds = (d, min, max) => (!!min && dayDiff(startOfDay(min), d) < 0) || (!!max && dayDiff(d, startOfDay(max)) < 0);
/** Cases d'un mois : `null` pour les vides de tête (selon le premier jour de la semaine), puis chaque jour. */
export function monthCells(year, month, weekStartsOn = 1) {
    const lead = (new Date(year, month, 1).getDay() - weekStartsOn + 7) % 7;
    const days = new Date(year, month + 1, 0).getDate();
    return [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => new Date(year, month, i + 1))];
}
/** Page de 12 années contenant `year`. */
export function yearsPage(year) {
    const first = year - (((year % 12) + 12) % 12);
    return Array.from({ length: 12 }, (_, i) => first + i);
}
/**
 * État d'un jour vis-à-vis de la plage affichée. Entre deux clics (`from` posé, `to` absent),
 * `hover` sert d'extrémité provisoire pour l'aperçu.
 */
export function cellState(day, from, to, hover = null) {
    if (!from)
        return null;
    const end = to ?? hover;
    if (!end)
        return isSameDay(day, from) ? 'single' : null;
    const { from: a, to: b } = orderRange(from, end);
    if (isSameDay(a, b))
        return isSameDay(day, a) ? 'single' : null;
    if (isSameDay(day, a))
        return 'start';
    if (isSameDay(day, b))
        return 'end';
    return dayDiff(a, day) > 0 && dayDiff(day, b) > 0 ? 'mid' : null;
}
/** Raccourcis par défaut ; les libellés viennent de l'i18n. */
export function defaultPresets(labels, now = () => new Date()) {
    const day = () => startOfDay(now());
    return [
        { label: labels.today, range: () => ({ from: day(), to: day() }) },
        { label: labels.yesterday, range: () => ({ from: addDays(day(), -1), to: addDays(day(), -1) }) },
        { label: labels.last7, range: () => ({ from: addDays(day(), -6), to: day() }) },
        { label: labels.last30, range: () => ({ from: addDays(day(), -29), to: day() }) },
        { label: labels.thisMonth, range: () => ({ from: new Date(day().getFullYear(), day().getMonth(), 1), to: day() }) },
        {
            label: labels.lastMonth,
            range: () => ({ from: new Date(day().getFullYear(), day().getMonth() - 1, 1), to: new Date(day().getFullYear(), day().getMonth(), 0) }),
        },
    ];
}

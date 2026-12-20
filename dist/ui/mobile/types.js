/** Les feuilles sont portées dans <body> : elles portent leurs propres variables. */
export const MOBILE_VARS = [
    '--ms-surface: var(--color-surface-container-lowest, var(--surface-container-lowest, var(--surface, #fff)))',
    '--ms-surface-2: var(--color-surface-container, var(--surface-container, var(--surface-muted, #f1f1f4)))',
    '--ms-border: var(--color-outline-variant, var(--outline-variant, var(--border, #d9d9e0)))',
    '--ms-ink: var(--color-on-surface, var(--on-surface, var(--ink, #14141a)))',
    '--ms-muted: var(--color-on-surface-variant, var(--on-surface-variant, var(--ink-muted, #62626e)))',
    '--ms-accent: var(--accent, var(--color-primary, var(--primary-color, #5865f2)))',
    '--ms-accent-ink: var(--accent-ink, var(--color-on-primary, var(--on-primary-color, #fff)))',
].join(';');

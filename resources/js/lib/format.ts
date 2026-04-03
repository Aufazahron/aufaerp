/**
 * Format a date string to "31 Mar 2026" format.
 * Handles ISO strings, date-only strings, and null/undefined.
 */
export function formatDate(value: string | null | undefined): string {
    if (!value) return '—';

    // Handle both "2026-03-31" and "2026-03-31T00:00:00.000000Z"
    const date = new Date(value.includes('T') ? value : value + 'T00:00:00');

    if (isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat('en-GB', {
        day:   '2-digit',
        month: 'short',
        year:  'numeric',
    }).format(date);
}

/**
 * Format a datetime string to "31 Mar 2026, 14:30" format.
 */
export function formatDateTime(value: string | null | undefined): string {
    if (!value) return '—';

    const date = new Date(value);
    if (isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat('en-GB', {
        day:    '2-digit',
        month:  'short',
        year:   'numeric',
        hour:   '2-digit',
        minute: '2-digit',
    }).format(date);
}

/**
 * Format a quantity number with thousand separators.
 */
export function formatQty(qty: number | null | undefined, unit?: string): string {
    if (qty === null || qty === undefined) return '—';
    const formatted = new Intl.NumberFormat('en-US').format(qty);
    return unit ? `${formatted} ${unit}` : formatted;
}

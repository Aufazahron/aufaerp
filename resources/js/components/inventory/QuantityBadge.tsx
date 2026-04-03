interface QuantityBadgeProps {
    qty: number;
    total?: number;
    unit?: string;
    variant?: 'default' | 'success' | 'warning' | 'danger';
    size?: 'sm' | 'md' | 'lg';
}

function autoVariant(qty: number, total?: number): QuantityBadgeProps['variant'] {
    if (qty === 0) return 'danger';
    if (total !== undefined) {
        const ratio = qty / total;
        if (ratio <= 0.2) return 'danger';
        if (ratio <= 0.5) return 'warning';
    }
    if (qty <= 5) return 'warning';
    return 'success';
}

const variantClasses = {
    default: 'bg-muted text-muted-foreground',
    success: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:ring-emerald-800/50',
    warning: 'bg-amber-50  text-amber-700  ring-1 ring-amber-200  dark:bg-amber-900/30  dark:text-amber-400  dark:ring-amber-800/50',
    danger:  'bg-red-50    text-red-700    ring-1 ring-red-200    dark:bg-red-900/30    dark:text-red-400    dark:ring-red-800/50',
};

export function QuantityBadge({ qty, total, unit, variant, size = 'sm' }: QuantityBadgeProps) {
    const v          = variant ?? autoVariant(qty, total);
    const sizeClass  = size === 'lg' ? 'px-3 py-1 text-base font-bold' : size === 'md' ? 'px-2.5 py-1 text-sm font-semibold' : 'px-2 py-0.5 text-xs font-semibold';
    const colorClass = variantClasses[v as keyof typeof variantClasses];

    return (
        <span className={`inline-flex items-center rounded-full tabular-nums ${colorClass} ${sizeClass}`}>
            {qty.toLocaleString()}
            {unit && <span className="ml-0.5 font-normal opacity-70">{unit}</span>}
            {total !== undefined && (
                <span className="ml-1 opacity-60">/ {total.toLocaleString()}</span>
            )}
        </span>
    );
}

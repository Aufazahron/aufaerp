import type { Location } from '@/types';

interface LocationBadgeProps {
    location?: Location | null;
    name?: string | null;
    showType?: boolean;
    size?: 'sm' | 'md';
}

const typeColors: Record<string, string> = {
    warehouse:     'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800/50',
    manufacturing: 'bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800/50',
    scrap:         'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800/50',
    customer:      'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800/50',
};

const typeSymbols: Record<string, string> = {
    warehouse:     '🏭',
    manufacturing: '⚙️',
    scrap:         '🗑️',
    customer:      '👤',
};

export function LocationBadge({ location, name, showType = false, size = 'sm' }: LocationBadgeProps) {
    const displayName = name ?? location?.full_name ?? location?.name ?? 'Unassigned';
    const type        = location?.type ?? 'warehouse';
    const colorClass  = typeColors[type] ?? 'bg-muted text-muted-foreground border';
    const sizeClass   = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm';

    if (!location && !name) {
        return (
            <span className={`inline-flex items-center rounded-full border bg-muted text-muted-foreground ${sizeClass}`}>
                Unassigned
            </span>
        );
    }

    return (
        <span className={`inline-flex items-center gap-1 rounded-full border font-medium ${colorClass} ${sizeClass}`}>
            {showType && <span>{typeSymbols[type]}</span>}
            {displayName}
        </span>
    );
}

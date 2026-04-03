interface StatusBadgeProps {
    status: string;
    size?: 'sm' | 'md';
}

const statusConfig: Record<string, { label: string; classes: string }> = {
    // Receiving
    draft:     { label: 'Draft',     classes: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
    confirmed: { label: 'Confirmed', classes: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400' },
    cancelled: { label: 'Cancelled', classes: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400' },
    // Serial
    available: { label: 'Available', classes: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400' },
    used:      { label: 'Used',      classes: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400' },
    scrap:     { label: 'Scrap',     classes: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400' },
    // Batch
    depleted:  { label: 'Depleted',  classes: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400' },
    // Movement
    receiving: { label: 'Receiving', classes: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400' },
    transfer:  { label: 'Transfer',  classes: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-400' },
    usage:     { label: 'Usage',     classes: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400' },
    // Location
    warehouse:     { label: 'Warehouse',     classes: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400' },
    manufacturing: { label: 'Manufacturing', classes: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400' },
    customer:      { label: 'Customer',      classes: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400' },
    // Item type
    serialized: { label: 'Serialized', classes: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-400' },
    batch:      { label: 'Batch',      classes: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-400' },
};

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
    const cfg = statusConfig[status] ?? { label: status, classes: 'bg-gray-100 text-gray-700' };
    const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm';

    return (
        <span className={`inline-flex items-center rounded-full font-medium ${sizeClass} ${cfg.classes}`}>
            {cfg.label}
        </span>
    );
}

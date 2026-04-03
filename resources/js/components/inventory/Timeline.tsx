import { StockMovement } from '@/types';
import { StatusBadge } from './StatusBadge';
import { formatDateTime } from '@/lib/format';
import { ArrowRight, PackageCheck, PackageX, ArrowLeftRight, Wrench } from 'lucide-react';

interface TimelineProps {
    movements: StockMovement[];
}

const movementIcons = {
    receiving: PackageCheck,
    transfer:  ArrowLeftRight,
    usage:     Wrench,
    scrap:     PackageX,
};

const movementColors: Record<string, string> = {
    receiving: 'border-teal-300 bg-teal-50 text-teal-700 dark:border-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
    transfer:  'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
    usage:     'border-purple-300 bg-purple-50 text-purple-700 dark:border-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
    scrap:     'border-red-300 bg-red-50 text-red-700 dark:border-red-700 dark:bg-red-900/30 dark:text-red-400',
};

export function Timeline({ movements }: TimelineProps) {
    if (movements.length === 0) {
        return (
            <div className="rounded-xl border border-dashed py-10 text-center text-muted-foreground">
                <p className="text-sm">No movement history yet.</p>
            </div>
        );
    }

    return (
        <div className="relative space-y-0">
            <div className="absolute top-5 bottom-5 left-5 w-px bg-border" />

            {movements.map((mv) => {
                const Icon      = movementIcons[mv.movement_type as keyof typeof movementIcons] ?? ArrowRight;
                const iconColor = movementColors[mv.movement_type] ?? 'border bg-muted text-muted-foreground';
                const fromName  = mv.from_location?.full_name ?? mv.from_location?.name;
                const toName    = mv.to_location?.full_name ?? mv.to_location?.name;

                return (
                    <div key={mv.id} className="relative flex gap-4 pb-5 last:pb-0">
                        <div className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 shadow-sm ${iconColor}`}>
                            <Icon className="h-4 w-4" />
                        </div>

                        <div className="flex-1 rounded-xl border bg-card p-4 shadow-sm">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <StatusBadge status={mv.movement_type} />
                                    <span className="text-sm font-medium text-foreground">
                                        {fromName
                                            ? `${fromName} → ${toName ?? '—'}`
                                            : `→ ${toName ?? '—'}`}
                                    </span>
                                </div>
                                <span className="text-xs text-muted-foreground whitespace-nowrap">
                                    {formatDateTime(mv.created_at)}
                                </span>
                            </div>
                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                                <span>Qty: <strong className="text-foreground">{mv.qty}</strong></span>
                                {mv.notes && <span>Note: {mv.notes}</span>}
                                {mv.created_by_user && <span>By: {mv.created_by_user.name}</span>}
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

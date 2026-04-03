import type { Location, ItemStock } from '@/types';
import { QuantityBadge } from './QuantityBadge';
import { ChevronRight, MapPin } from 'lucide-react';

interface HierarchyTreeProps {
    locations: Location[];
    stocks: ItemStock[];
}

export function HierarchyTree({ locations, stocks }: HierarchyTreeProps) {
    const roots      = locations.filter(l => !l.parent_id);
    const childrenOf = (id: number) => locations.filter(l => l.parent_id === id);

    const getQty = (locId: number): number =>
        stocks.find(s => s.location_id === locId)?.qty ?? 0;

    const getChildTotal = (locId: number): number =>
        childrenOf(locId).reduce((sum, c) => sum + getQty(c.id), 0);

    if (stocks.length === 0) {
        return (
            <div className="rounded-lg border border-dashed py-6 text-center text-sm text-muted-foreground">
                No stock in any location.
            </div>
        );
    }

    return (
        <div className="space-y-2">
            {roots.map(root => {
                const kids    = childrenOf(root.id);
                const rootQty = getQty(root.id);
                const total   = rootQty + getChildTotal(root.id);

                if (total === 0 && kids.length === 0) return null;

                return (
                    <div key={root.id} className="overflow-hidden rounded-lg border bg-card">
                        {/* Parent row */}
                        <div className="flex items-center justify-between px-4 py-3 bg-muted/40">
                            <div className="flex items-center gap-2">
                                <MapPin className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm font-semibold text-foreground">{root.name}</span>
                                <span className="text-xs text-muted-foreground capitalize">({root.type})</span>
                            </div>
                            <QuantityBadge qty={total} size="md" />
                        </div>

                        {/* Children */}
                        {kids.length > 0 && (
                            <div className="divide-y divide-border">
                                {kids.map(child => {
                                    const qty = getQty(child.id);
                                    if (qty === 0) return null;
                                    return (
                                        <div key={child.id} className="flex items-center justify-between px-4 py-2.5 pl-10">
                                            <div className="flex items-center gap-2 text-muted-foreground">
                                                <ChevronRight className="h-3.5 w-3.5 opacity-40" />
                                                <span className="text-sm">{child.name}</span>
                                            </div>
                                            <QuantityBadge qty={qty} size="sm" />
                                        </div>
                                    );
                                })}
                                {rootQty > 0 && (
                                    <div className="flex items-center justify-between px-4 py-2.5 pl-10 bg-primary/5">
                                        <span className="text-xs text-muted-foreground italic">Direct stock at {root.name}</span>
                                        <QuantityBadge qty={rootQty} size="sm" />
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

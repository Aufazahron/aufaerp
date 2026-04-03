import { Link } from '@inertiajs/react';
import type { Item, Location } from '@/types';
import { QuantityBadge } from './QuantityBadge';
import { ArrowRight, Package } from 'lucide-react';

interface StockTableProps {
    items: Item[];
    locations: Location[];
    stockMap: Record<number, Record<number, number>>;
}

export function StockTable({ items, locations, stockMap }: StockTableProps) {
    if (items.length === 0) {
        return (
            <div className="rounded-xl border border-dashed py-16 text-center">
                <Package className="mx-auto h-10 w-10 text-muted-foreground/30 mb-3" />
                <p className="text-sm text-muted-foreground">No stock data available.</p>
                <p className="text-xs text-muted-foreground/60 mt-1">Confirm a receiving to start tracking stock.</p>
            </div>
        );
    }

    return (
        <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b bg-muted/40">
                            <th className="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap">
                                Part Number
                            </th>
                            <th className="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Part Name
                            </th>
                            <th className="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Type
                            </th>
                            <th className="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Stock in Location
                            </th>
                            <th className="px-4 py-3.5 text-center text-xs font-semibold uppercase tracking-wider text-foreground bg-muted/60 whitespace-nowrap">
                                Total
                            </th>
                            <th className="px-4 py-3.5" />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                        {items.map(item => {
                            const itemStock   = stockMap[item.id] ?? {};
                            const total       = Object.values(itemStock).reduce((s, q) => s + q, 0);

                            // Build list of locations that have stock for this item
                            const stockEntries = locations
                                .map(loc => ({ loc, qty: itemStock[loc.id] ?? 0 }))
                                .filter(e => e.qty > 0);

                            return (
                                <tr key={item.id}
                                    className="group hover:bg-muted/30 transition-colors cursor-pointer">
                                    <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                                        {item.part_number}
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <p className="font-medium text-foreground">{item.part_name}</p>
                                        <p className="text-xs text-muted-foreground">{item.category?.name}</p>
                                    </td>
                                    <td className="px-4 py-3.5">
                                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                                            item.is_serialized
                                                ? 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400'
                                                : 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400'
                                        }`}>
                                            {item.is_serialized ? 'Serial' : 'Batch'}
                                        </span>
                                    </td>

                                    {/* Stock in Location — inline chips */}
                                    <td className="px-4 py-3.5">
                                        {stockEntries.length === 0 ? (
                                            <span className="text-xs text-muted-foreground/40">No stock</span>
                                        ) : (
                                            <div className="flex flex-wrap gap-1.5">
                                                {stockEntries.map(({ loc, qty }) => (
                                                    <span
                                                        key={loc.id}
                                                        className="inline-flex items-center gap-1 rounded-md border bg-muted/40 px-2 py-0.5 text-xs"
                                                    >
                                                        <span className="text-foreground font-medium">
                                                            {loc.full_name ?? loc.name}
                                                        </span>
                                                        <span className="text-muted-foreground">
                                                            ({qty.toLocaleString()})
                                                        </span>
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </td>

                                    <td className="px-4 py-3.5 text-center bg-muted/20">
                                        <QuantityBadge qty={total} size="md" />
                                    </td>
                                    <td className="px-4 py-3.5 text-right">
                                        <Link href={`/inventory/stocks/${item.id}`}
                                            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-muted transition-all">
                                            Detail <ArrowRight className="h-3 w-3" />
                                        </Link>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { StatusBadge } from '@/components/inventory/StatusBadge';
import { LocationBadge } from '@/components/inventory/LocationBadge';
import { QuantityBadge } from '@/components/inventory/QuantityBadge';
import { HierarchyTree } from '@/components/inventory/HierarchyTree';
import { formatDate } from '@/lib/format';
import type { BreadcrumbItem, Item, ItemStock, Location, ReceivingSerial, InventoryBatch } from '@/types';
import { ArrowLeft, QrCode, SearchCheck } from 'lucide-react';

interface BatchLocationEntry {
    id: number;
    name: string;
    qty: number;
}

interface Props {
    item: Item;
    units: (ReceivingSerial | InventoryBatch)[];
    stocks: ItemStock[];
    batchLocations: Record<number, BatchLocationEntry[]>;
}

function isSerial(unit: ReceivingSerial | InventoryBatch): unit is ReceivingSerial {
    return 'external_sn' in unit;
}

export default function StocksShow({ item, units, stocks, batchLocations }: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Inventory', href: '/inventory' },
        { title: 'Stock Overview', href: '/inventory/stocks' },
        { title: item.part_name, href: `/inventory/stocks/${item.id}` },
    ];

    const totalQty   = stocks.reduce((s, st) => s + st.qty, 0);
    const allLocations = stocks.map(s => s.location).filter(Boolean) as Location[];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Stock — ${item.part_name}`} />
            <div className="flex flex-col gap-6 p-6 max-w-6xl">

                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <Link href="/inventory/stocks"
                            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-1">
                            <ArrowLeft className="h-4 w-4" /> Stock Overview
                        </Link>
                        <h1 className="text-2xl font-bold tracking-tight">{item.part_name}</h1>
                        <div className="flex items-center gap-3 mt-1">
                            <span className="font-mono text-sm text-muted-foreground">{item.part_number}</span>
                            <StatusBadge status={item.is_serialized ? 'serialized' : 'batch'} />
                            <span className="text-sm text-muted-foreground">{item.category?.name} · {item.uom?.symbol}</span>
                        </div>
                    </div>
                    <div className="rounded-xl border bg-card px-5 py-3 text-center shadow-sm shrink-0">
                        <p className="text-xs text-muted-foreground uppercase tracking-wider">Total Stock</p>
                        <p className="text-3xl font-bold mt-0.5">{totalQty.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">{item.uom?.symbol}</p>
                    </div>
                </div>

                    {/* Stock by Location */}
                    <div className="lg:col-span-1">
                        <div className="rounded-xl border bg-card shadow-sm">
                            <div className="border-b px-5 py-4">
                                <h2 className="text-sm font-semibold">Stock by Location</h2>
                            </div>
                            <div className="p-4">
                                <HierarchyTree locations={allLocations} stocks={stocks} />
                            </div>
                        </div>
                    </div>
                <div className="grid gap-6 lg:grid-cols">


                    {/* Units Table */}
                    <div className="lg:col-span-2">
                        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
                            <div className="border-b px-5 py-4">
                                <h2 className="text-sm font-semibold">
                                    {item.is_serialized ? 'Serial Units' : 'Batches'}
                                    <span className="ml-2 text-muted-foreground font-normal">({units.length})</span>
                                </h2>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b bg-muted/40">
                                            {item.is_serialized ? (
                                                <>
                                                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Internal SN</th>
                                                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">External SN</th>
                                                </>
                                            ) : (
                                                <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Batch SN</th>
                                            )}
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Barcode</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Location</th>
                                            {!item.is_serialized && (
                                                <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground">Qty</th>
                                            )}
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Received</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Status</th>
                                            <th className="px-4 py-3" />
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border/50">
                                        {units.length === 0 && (
                                            <tr>
                                                <td colSpan={8} className="px-4 py-10 text-center text-sm text-muted-foreground">No units found.</td>
                                            </tr>
                                        )}
                                        {units.map(unit => {
                                            const serial = isSerial(unit) ? unit : null;
                                            const batch  = !isSerial(unit) ? unit : null;
                                            const rcv    = unit.receiving_item?.receiving;
                                            return (
                                                <tr key={unit.id} className="group hover:bg-muted/30 transition-colors">
                                                    {serial ? (
                                                        <>
                                                            <td className="px-4 py-3 font-mono text-xs">{serial.internal_sn}</td>
                                                            <td className="px-4 py-3 text-xs text-muted-foreground">{serial.external_sn ?? '—'}</td>
                                                        </>
                                                    ) : (
                                                        <td className="px-4 py-3 font-mono text-xs">{batch!.internal_sn}</td>
                                                    )}
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-1.5">
                                                            <QrCode className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                                            <span className="font-mono text-xs text-muted-foreground">{unit.barcode}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {serial ? (
                                                            // Serial — single known location from serial.location_id
                                                            <LocationBadge location={serial.location} />
                                                        ) : (() => {
                                                            // Batch — use movement-replayed distribution (accurate)
                                                            const locs = batchLocations[batch!.id] ?? [];
                                                            if (locs.length === 0) {
                                                                // No movements found — fallback
                                                                return <LocationBadge location={batch!.location} />;
                                                            }
                                                            return (
                                                                <div className="flex flex-wrap gap-1">
                                                                    {locs.map(loc => (
                                                                        <span key={loc.id}
                                                                            className="inline-flex items-center gap-1 rounded-md border bg-muted/40 px-2 py-0.5 text-xs">
                                                                            <span className="font-medium text-foreground">{loc.name}</span>
                                                                            <span className="text-muted-foreground">({loc.qty})</span>
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            );
                                                        })()}
                                                    </td>
                                                    {batch && (
                                                        <td className="px-4 py-3 text-center">
                                                            <QuantityBadge qty={batch.qty_available} total={batch.qty_initial} size="sm" />
                                                        </td>
                                                    )}
                                                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                                                        {formatDate(rcv?.received_date)}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <StatusBadge status={unit.status} />
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <Link
                                                            href={`/inventory/traceability?query=${encodeURIComponent(unit.barcode ?? unit.internal_sn)}`}
                                                            className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-muted transition-all"
                                                        >
                                                            <SearchCheck className="h-3 w-3" /> Trace
                                                        </Link>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { StatsCard } from '@/components/inventory/StatsCard';
import { StatusBadge } from '@/components/inventory/StatusBadge';
import { formatDate } from '@/lib/format';
import type { BreadcrumbItem, StockMovement, Receiving } from '@/types';
import {
    Package,
    Truck,
    ClipboardList,
    ArrowLeftRight,
    Layers,
    CheckCircle,
    AlertTriangle,
} from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventory', href: '/inventory' },
];

interface LowStockItem {
    part_name: string;
    part_number: string;
    location: string;
    qty: number;
}

interface Props {
    stats: {
        total_items: number;
        total_receivings: number;
        open_receivings: number;
        movements_today: number;
        total_batches: number;
        available_serials: number;
    };
    recent_movements: StockMovement[];
    recent_receivings: Receiving[];
    low_stock_items: LowStockItem[];
}

export default function InventoryDashboard({ stats, recent_movements, recent_receivings, low_stock_items }: Props) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Inventory Dashboard" />
            <div className="flex flex-col gap-6 p-6">

                {/* Header */}
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Inventory Dashboard</h1>
                    <p className="text-muted-foreground text-sm mt-1">Overview of your inventory status and recent activity.</p>
                </div>

                {/* KPI Cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                    <StatsCard title="Total Items"       value={stats.total_items}       icon={Package}       color="blue"   />
                    <StatsCard title="Total Receivings"  value={stats.total_receivings}  icon={Truck}         color="green"  />
                    <StatsCard title="Open (Draft) GRs"  value={stats.open_receivings}   icon={ClipboardList} color="amber"  />
                    <StatsCard title="Movements Today"   value={stats.movements_today}   icon={ArrowLeftRight} color="purple" />
                    <StatsCard title="Active Batches"    value={stats.total_batches}     icon={Layers}        color="indigo" />
                    <StatsCard title="Available Serials" value={stats.available_serials} icon={CheckCircle}   color="green"  />
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Recent Receivings */}
                    <div className="rounded-xl border bg-card shadow-sm">
                        <div className="flex items-center justify-between border-b px-5 py-4">
                            <h2 className="font-semibold text-sm">Recent Receivings</h2>
                            <Link href="/inventory/receiving" className="text-xs text-primary hover:underline">View all</Link>
                        </div>
                        <div className="divide-y">
                            {recent_receivings.length === 0 && (
                                <p className="px-5 py-4 text-sm text-muted-foreground">No receivings yet.</p>
                            )}
                            {recent_receivings.map(rcv => (
                                <Link key={rcv.id} href={`/inventory/receiving/${rcv.id}`}
                                    className="flex items-center justify-between px-5 py-3 hover:bg-muted/40 transition-colors">
                                    <div>
                                        <p className="text-sm font-medium font-mono">{rcv.receiving_number}</p>
                                        <p className="text-xs text-muted-foreground">{rcv.vendor?.name}</p>
                                    </div>
                                    <StatusBadge status={rcv.status} />
                                </Link>
                            ))}
                        </div>
                    </div>

                    {/* Recent Movements */}
                    <div className="rounded-xl border bg-card shadow-sm lg:col-span-2">
                        <div className="flex items-center justify-between border-b px-5 py-4">
                            <h2 className="font-semibold text-sm">Recent Movements</h2>
                            <Link href="/inventory/movements" className="text-xs text-primary hover:underline">View all</Link>
                        </div>
                        <div className="divide-y">
                            {recent_movements.length === 0 && (
                                <p className="px-5 py-4 text-sm text-muted-foreground">No movements yet.</p>
                            )}
                            {recent_movements.map(mv => (
                                <div key={mv.id} className="flex items-center justify-between px-5 py-3">
                                    <div className="flex items-center gap-3">
                                        <StatusBadge status={mv.movement_type} />
                                        <div>
                                            <p className="text-sm font-medium">{mv.item?.part_name}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {mv.from_location?.name ?? '—'} → {mv.to_location?.name ?? '—'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-semibold">×{mv.qty}</p>
                                        <p className="text-xs text-muted-foreground">{formatDate(mv.created_at)}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Low Stock Warning */}
                {low_stock_items.length > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/20 shadow-sm">
                        <div className="flex items-center gap-2 border-b border-amber-200 dark:border-amber-900/50 px-5 py-4">
                            <AlertTriangle className="h-4 w-4 text-amber-600" />
                            <h2 className="font-semibold text-sm text-amber-800 dark:text-amber-400">Low Stock Alert</h2>
                        </div>
                        <div className="divide-y divide-amber-100 dark:divide-amber-900/30">
                            {low_stock_items.map((item, i) => (
                                <div key={i} className="flex items-center justify-between px-5 py-3">
                                    <div>
                                        <p className="text-sm font-medium">{item.part_name}</p>
                                        <p className="text-xs text-muted-foreground font-mono">{item.part_number} · {item.location}</p>
                                    </div>
                                    <span className="text-sm font-bold text-amber-700 dark:text-amber-400">{item.qty} left</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

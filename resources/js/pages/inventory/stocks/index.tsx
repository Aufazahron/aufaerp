import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { DataTable, DtColumn } from '@/components/inventory/DataTable';
import { QuantityBadge } from '@/components/inventory/QuantityBadge';
import { useServerTable } from '@/hooks/useServerTable';
import type { BreadcrumbItem, Location } from '@/types';
import { Layers, ArrowRight } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventory', href: '/inventory' },
    { title: 'Stock Overview', href: '/inventory/stocks' },
];

interface StockRow {
    id: number;
    part_number: string;
    part_name: string;
    is_serialized: boolean;
    category: string | null;
    uom: string | null;
    stocks: Record<number, number>;
    total: number;
}

interface Props { locations: Location[]; }

export default function StocksIndex({ locations }: Props) {
    const dt = useServerTable<StockRow>({
        url: '/inventory/stocks/data',
        initialOrderCol: 'part_number',
    });

    // Build dynamic columns: fixed + location columns + total
    const columns: DtColumn<StockRow>[] = [
        {
            key: 'part_number', header: 'Part Number', sortable: true,
            cellClass: 'font-mono text-xs text-muted-foreground',
            render: r => r.part_number,
        },
        {
            key: 'part_name', header: 'Part Name', sortable: true,
            render: r => (
                <div>
                    <p className="font-medium text-foreground">{r.part_name}</p>
                    {r.category && <p className="text-xs text-muted-foreground">{r.category}</p>}
                </div>
            ),
        },
        {
            key: 'type', header: 'Type',
            render: r => (
                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                    r.is_serialized
                        ? 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400'
                        : 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400'
                }`}>
                    {r.is_serialized ? 'Serial' : 'Batch'}
                </span>
            ),
        },
        // Single "Stock in Location" column
        {
            key: 'stock_in_location',
            header: 'Stock in Location',
            render: (r: StockRow) => {
                const entries = locations
                    .map(loc => ({ loc, qty: r.stocks[loc.id] ?? 0 }))
                    .filter(e => e.qty > 0);

                if (entries.length === 0)
                    return <span className="text-xs text-muted-foreground/40">No stock</span>;

                return (
                    <div className="flex flex-wrap gap-1.5">
                        {entries.map(({ loc, qty }) => (
                            <span key={loc.id}
                                className="inline-flex items-center gap-1 rounded-md border bg-muted/40 px-2 py-0.5 text-xs">
                                <span className="font-medium text-foreground">
                                    {(loc as any).full_name ?? loc.name}
                                </span>
                                <span className="text-muted-foreground">({qty.toLocaleString()})</span>
                            </span>
                        ))}
                    </div>
                );
            },
        },
        // Total column
        {
            key: 'total',
            header: <span className="font-bold">Total</span>,
            headerClass: 'bg-muted/60 text-foreground text-center',
            cellClass: 'text-center bg-muted/20',
            render: r => <QuantityBadge qty={r.total} size="md" />,
        },
        // Detail link
        {
            key: 'actions', header: '',
            render: r => (
                <Link href={`/inventory/stocks/${r.id}`}
                    className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-muted transition-all">
                    Detail <ArrowRight className="h-3 w-3" />
                </Link>
            ),
        },
    ];

    // Location summary chips (total stock per location across all items)
    const locTotals = locations.map(loc => ({
        loc,
        total: dt.rows.reduce((s, r) => s + (r.stocks[loc.id] ?? 0), 0),
    })).filter(x => x.total > 0);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Stock Overview" />
            <div className="flex flex-col gap-6 p-6">

                {/* Header */}
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                        <Layers className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Stock Overview</h1>
                        <p className="text-sm text-muted-foreground">
                            {dt.recordsTotal} item types · {locations.length} active locations
                        </p>
                    </div>
                </div>

                {/* Location chips */}
                {locTotals.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                        {locTotals.map(({ loc, total }) => (
                            <div key={loc.id}
                                className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs shadow-sm">
                                <span className="font-medium text-foreground">{loc.name}</span>
                                <span className="rounded-full bg-primary/10 px-2 py-0.5 font-semibold text-primary tabular-nums">
                                    {total.toLocaleString()}
                                </span>
                            </div>
                        ))}
                    </div>
                )}

                <DataTable
                    columns={columns}
                    rows={dt.rows}
                    loading={dt.loading}
                    recordsTotal={dt.recordsTotal}
                    recordsFiltered={dt.recordsFiltered}
                    search={dt.search}
                    onSearch={dt.setSearch}
                    length={dt.length}
                    onLength={dt.setLength}
                    orderCol={dt.orderCol}
                    orderDir={dt.orderDir}
                    onSort={dt.sort}
                    currentPage={dt.currentPage}
                    totalPages={dt.totalPages}
                    onPage={dt.goToPage}
                    start={dt.start}
                    searchPlaceholder="Search part number or name..."
                    emptyText="No items with stock found."
                />
            </div>
        </AppLayout>
    );
}

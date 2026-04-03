import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { DataTable, DtColumn } from '@/components/inventory/DataTable';
import { useServerTable } from '@/hooks/useServerTable';
import type { BreadcrumbItem, Location } from '@/types';
import { Hash, QrCode, MapPin, Package, SearchCheck } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventory', href: '/inventory' },
    { title: 'Serials', href: '/inventory/serials' },
];

interface SerialRow {
    id: number;
    internal_sn: string;
    external_sn: string | null;
    barcode: string | null;
    status: string;
    location: string | null;
    item: { id: number; part_name: string; part_number: string; type: string; is_consumable: boolean } | null;
    receiving: { number: string; date: string } | null;
    created_at: string;
}

const STATUS_COLORS: Record<string, string> = {
    in_stock:    'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30',
    consumed:    'bg-gray-100 text-gray-500 dark:bg-gray-800',
    scrapped:    'bg-red-100 text-red-600 dark:bg-red-900/30',
    available:   'bg-blue-100 text-blue-700 dark:bg-blue-900/30',
    in_use:      'bg-violet-100 text-violet-700 dark:bg-violet-900/30',
    maintenance: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30',
    broken:      'bg-red-100 text-red-600 dark:bg-red-900/30',
};

interface Props { locations: Location[] }

export default function SerialsIndex({ locations }: Props) {
    const [status,   setStatus]   = useState('');
    const [itemType, setItemType] = useState('');

    const dt = useServerTable<SerialRow>({
        url: '/inventory/serials/data',
        initialOrderCol: 'created_at',
        initialOrderDir: 'desc',
        extraParams: { status, item_type: itemType },
    });

    function onStatus(v: string)   { setStatus(v);   dt.reload({ status: v, item_type: itemType }); }
    function onItemType(v: string) { setItemType(v); dt.reload({ status, item_type: v }); }

    const columns: DtColumn<SerialRow>[] = [
        {
            key: 'internal_sn', header: 'Internal SN', sortable: false,
            render: r => (
                <div className="flex items-center gap-2">
                    <Hash className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="font-mono text-xs font-semibold">{r.internal_sn}</span>
                </div>
            ),
        },
        {
            key: 'item', header: 'Item',
            render: r => r.item ? (
                <div>
                    <p className="text-sm font-medium">{r.item.part_name}</p>
                    <p className="font-mono text-xs text-muted-foreground">{r.item.part_number}</p>
                </div>
            ) : <span className="text-muted-foreground">—</span>,
        },
        {
            key: 'external_sn', header: 'External SN',
            render: r => <span className="font-mono text-xs text-muted-foreground">{r.external_sn ?? '—'}</span>,
        },
        {
            key: 'barcode', header: 'Barcode',
            render: r => r.barcode ? (
                <div className="flex items-center gap-1.5">
                    <QrCode className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="font-mono text-xs">{r.barcode}</span>
                </div>
            ) : <span className="text-xs text-muted-foreground/50 italic">no barcode</span>,
        },
        {
            key: 'status', header: 'Status',
            render: r => (
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_COLORS[r.status] ?? 'bg-muted text-muted-foreground'}`}>
                    {r.status.replace('_', ' ')}
                </span>
            ),
        },
        {
            key: 'location', header: 'Location',
            render: r => r.location ? (
                <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="text-xs">{r.location}</span>
                </div>
            ) : <span className="text-xs text-muted-foreground/50 italic">unassigned</span>,
        },
        {
            key: 'receiving', header: 'Receiving',
            render: r => r.receiving ? (
                <span className="font-mono text-xs text-muted-foreground">{r.receiving.number}</span>
            ) : <span className="text-muted-foreground">—</span>,
        },
        {
            key: 'actions', header: '', headerClass: 'text-right',
            render: r => (
                <Link href={`/inventory/traceability?query=${encodeURIComponent(r.internal_sn)}`}
                    className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs text-muted-foreground hover:bg-muted transition-colors">
                    <SearchCheck className="h-3.5 w-3.5" /> Trace
                </Link>
            ),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Inventory Serials" />
            <div className="flex flex-col gap-6 p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Inventory Serials</h1>
                        <p className="text-sm text-muted-foreground mt-1">All tracked serial numbers across items and tools</p>
                    </div>
                </div>

                <DataTable
                    columns={columns} rows={dt.rows} loading={dt.loading}
                    recordsTotal={dt.recordsTotal} recordsFiltered={dt.recordsFiltered}
                    search={dt.search} onSearch={dt.setSearch}
                    length={dt.length} onLength={dt.setLength}
                    orderCol={dt.orderCol} orderDir={dt.orderDir} onSort={dt.sort}
                    currentPage={dt.currentPage} totalPages={dt.totalPages} onPage={dt.goToPage}
                    start={dt.start} searchPlaceholder="Search SN, barcode, or item..."
                    emptyIcon={<Hash className="h-8 w-8" />} emptyText="No serials found."
                    toolbar={
                        <div className="flex items-center gap-2">
                            <select value={itemType} onChange={e => onItemType(e.target.value)}
                                className="rounded-lg border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
                                <option value="">All Types</option>
                                <option value="part">Part</option>
                                <option value="product">Product</option>
                                <option value="tool">Tool</option>
                            </select>
                            <select value={status} onChange={e => onStatus(e.target.value)}
                                className="rounded-lg border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
                                <option value="">All Statuses</option>
                                <optgroup label="Consumable">
                                    <option value="in_stock">In Stock</option>
                                    <option value="consumed">Consumed</option>
                                    <option value="scrapped">Scrapped</option>
                                </optgroup>
                                <optgroup label="Non-Consumable">
                                    <option value="available">Available</option>
                                    <option value="in_use">In Use</option>
                                    <option value="maintenance">Maintenance</option>
                                    <option value="broken">Broken</option>
                                </optgroup>
                            </select>
                        </div>
                    }
                />
            </div>
        </AppLayout>
    );
}

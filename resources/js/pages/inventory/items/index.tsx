import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { DataTable, DtColumn } from '@/components/inventory/DataTable';
import { StatusBadge } from '@/components/inventory/StatusBadge';
import { useServerTable } from '@/hooks/useServerTable';
import type { BreadcrumbItem, ItemCategory } from '@/types';
import { Plus, Pencil, Trash2, Package, Box, Wrench } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventory', href: '/inventory' },
    { title: 'Items', href: '/inventory/items' },
];

interface ItemRow {
    id: number;
    part_number: string;
    part_name: string;
    type: 'part' | 'product' | 'tool';
    is_serialized: boolean;
    is_consumable: boolean;
    category: { code: string | null; name: string | null };
    uom: { symbol: string | null };
}

const TYPE_ICONS: Record<string, React.ElementType> = { part: Box, product: Package, tool: Wrench };
const TYPE_COLORS: Record<string, string> = {
    part:    'text-blue-600 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
    product: 'text-violet-600 bg-violet-50 dark:bg-violet-900/20 border-violet-200 dark:border-violet-800',
    tool:    'text-amber-600 bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800',
};

interface Props { categories: ItemCategory[] }

export default function ItemsIndex({ categories }: Props) {
    const [category, setCategory] = useState('');
    const [type,     setType]     = useState('');

    const dt = useServerTable<ItemRow>({
        url: '/inventory/items/data',
        initialOrderCol: 'part_number',
        extraParams: { category, type },
    });

    function onCategory(v: string) { setCategory(v); dt.reload({ category: v, type }); }
    function onType(v: string)     { setType(v);     dt.reload({ category, type: v }); }

    function destroy(item: ItemRow) {
        if (!confirm(`Delete "${item.part_name}"? This cannot be undone.`)) return;
        router.delete(`/inventory/items/${item.id}`, { onSuccess: () => dt.reload() });
    }

    const columns: DtColumn<ItemRow>[] = [
        {
            key: 'part_number', header: 'Part Number', sortable: true, cellClass: 'font-mono text-xs',
            render: r => r.part_number,
        },
        {
            key: 'part_name', header: 'Part Name', sortable: true,
            render: r => (
                <div>
                    <span className="font-medium">{r.part_name}</span>
                    {r.category?.code && <span className="ml-2 text-xs text-muted-foreground">{r.category.code}</span>}
                </div>
            ),
        },
        {
            key: 'type', header: 'Type',
            render: r => {
                const Icon = TYPE_ICONS[r.type] ?? Box;
                return (
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium ${TYPE_COLORS[r.type] ?? ''}`}>
                        <Icon className="h-3 w-3" />
                        {r.type.charAt(0).toUpperCase() + r.type.slice(1)}
                    </span>
                );
            },
        },
        {
            key: 'tracking', header: 'Tracking',
            render: r => (
                <div className="flex flex-col gap-1">
                    <StatusBadge status={r.is_serialized ? 'serialized' : 'batch'} />
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium
                        ${r.is_consumable
                            ? 'bg-red-50 text-red-600 dark:bg-red-900/20'
                            : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20'}`}>
                        {r.is_consumable ? '🔥 Consumable' : '♻️ Reusable'}
                    </span>
                </div>
            ),
        },
        {
            key: 'uom', header: 'UoM',
            render: r => <span className="text-muted-foreground text-xs">{r.uom?.symbol}</span>,
        },
        {
            key: 'actions', header: '', headerClass: 'text-right',
            render: r => (
                <div className="flex items-center justify-end gap-1.5">
                    <Link href={`/inventory/items/${r.id}/edit`}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
                        <Pencil className="h-4 w-4" />
                    </Link>
                    <button onClick={() => destroy(r)}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/30 transition-colors">
                        <Trash2 className="h-4 w-4" />
                    </button>
                </div>
            ),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Items" />
            <div className="flex flex-col gap-6 p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Item Master</h1>
                        <p className="text-sm text-muted-foreground mt-1">{dt.recordsTotal} items registered</p>
                    </div>
                    <Link href="/inventory/items/create"
                        className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors">
                        <Plus className="h-4 w-4" /> Add Item
                    </Link>
                </div>

                <DataTable
                    columns={columns} rows={dt.rows} loading={dt.loading}
                    recordsTotal={dt.recordsTotal} recordsFiltered={dt.recordsFiltered}
                    search={dt.search} onSearch={dt.setSearch}
                    length={dt.length} onLength={dt.setLength}
                    orderCol={dt.orderCol} orderDir={dt.orderDir} onSort={dt.sort}
                    currentPage={dt.currentPage} totalPages={dt.totalPages} onPage={dt.goToPage}
                    start={dt.start} searchPlaceholder="Search part name or number..."
                    emptyIcon={<Package className="h-8 w-8" />} emptyText="No items found."
                    toolbar={
                        <div className="flex items-center gap-2">
                            <select value={category} onChange={e => onCategory(e.target.value)}
                                className="rounded-lg border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
                                <option value="">All Categories</option>
                                {categories.map(c => <option key={c.id} value={String(c.id)}>{c.code} — {c.name}</option>)}
                            </select>
                            <select value={type} onChange={e => onType(e.target.value)}
                                className="rounded-lg border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
                                <option value="">All Types</option>
                                <option value="part">Part</option>
                                <option value="product">Product</option>
                                <option value="tool">Tool</option>
                            </select>
                        </div>
                    }
                />
            </div>
        </AppLayout>
    );
}

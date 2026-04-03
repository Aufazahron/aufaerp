import { Head } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { DataTable, DtColumn } from '@/components/inventory/DataTable';
import { StatusBadge } from '@/components/inventory/StatusBadge';
import { useServerTable } from '@/hooks/useServerTable';
import { formatDate } from '@/lib/format';
import type { BreadcrumbItem } from '@/types';
import { QrCode, Pencil, Check, X, AlertCircle } from 'lucide-react';
import axios from 'axios';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventory', href: '/inventory' },
    { title: 'Barcodes', href: '/inventory/barcodes' },
];

interface BarcodeRow {
    id: number;
    type: 'serial' | 'batch';
    barcode: string | null;
    internal_sn: string;
    external_sn: string | null;
    item: { part_name: string; part_number: string };
    location: string | null;
    status: string;
    qty_initial?: number;
    qty_available?: number;
    created_at: string;
}

export default function BarcodesIndex() {
    const [type, setType]       = useState('');
    const [editId, setEditId]   = useState<{ id: number; type: string } | null>(null);
    const [editVal, setEditVal] = useState('');
    const [saving, setSaving]   = useState(false);
    const [editErr, setEditErr] = useState('');

    const dt = useServerTable<BarcodeRow>({
        url: '/inventory/barcodes/data',
        initialOrderDir: 'desc',
        extraParams: { type },
    });

    function onType(v: string) { setType(v); dt.reload({ type: v }); }

    function startEdit(row: BarcodeRow) {
        setEditId({ id: row.id, type: row.type });
        setEditVal(row.barcode ?? '');
        setEditErr('');
    }
    function cancelEdit() { setEditId(null); setEditErr(''); }

    async function saveEdit(row: BarcodeRow) {
        setSaving(true); setEditErr('');
        try {
            const res = await axios.put(`/inventory/barcodes/${row.type}/${row.id}`, {
                barcode: editVal.trim() || null,
            });
            dt.reload();
            cancelEdit();
        } catch (err: any) {
            setEditErr(err.response?.data?.error ?? 'Save failed.');
        } finally {
            setSaving(false);
        }
    }

    const isEditing = (row: BarcodeRow) => editId?.id === row.id && editId?.type === row.type;

    const columns: DtColumn<BarcodeRow>[] = [
        {
            key: 'type', header: 'Type',
            render: r => (
                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                    r.type === 'serial'
                        ? 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400'
                        : 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400'
                }`}>
                    {r.type === 'serial' ? 'Serial' : 'Batch'}
                </span>
            ),
        },
        {
            key: 'barcode', header: 'Barcode',
            render: r => {
                if (isEditing(r)) {
                    return (
                        <div className="flex flex-col gap-1 min-w-[200px]">
                            <div className="flex items-center gap-1.5">
                                <input
                                    autoFocus
                                    type="text"
                                    value={editVal}
                                    onChange={e => setEditVal(e.target.value)}
                                    placeholder="Leave empty to clear barcode"
                                    className="flex-1 rounded border bg-background px-2 py-1 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
                                />
                                <button onClick={() => saveEdit(r)} disabled={saving}
                                    className="rounded p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors disabled:opacity-40">
                                    <Check className="h-3.5 w-3.5" />
                                </button>
                                <button onClick={cancelEdit}
                                    className="rounded p-1 text-muted-foreground hover:bg-muted transition-colors">
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            </div>
                            {editErr && (
                                <div className="flex items-center gap-1 text-xs text-red-500">
                                    <AlertCircle className="h-3 w-3" /> {editErr}
                                </div>
                            )}
                        </div>
                    );
                }
                return r.barcode
                    ? <span className="font-mono text-xs">{r.barcode}</span>
                    : <span className="text-xs italic text-muted-foreground/50">no barcode</span>;
            },
        },
        {
            key: 'internal_sn', header: 'Internal SN',
            cellClass: 'font-mono text-xs text-muted-foreground',
            render: r => r.internal_sn,
        },
        {
            key: 'item', header: 'Item',
            render: r => (
                <div>
                    <p className="font-medium text-xs">{r.item.part_name}</p>
                    <p className="font-mono text-xs text-muted-foreground">{r.item.part_number}</p>
                </div>
            ),
        },
        {
            key: 'location', header: 'Location',
            render: r => <span className="text-xs text-muted-foreground">{r.location ?? '—'}</span>,
        },
        {
            key: 'qty', header: 'Qty',
            render: r => r.qty_available !== undefined
                ? <span className="text-xs tabular-nums">{r.qty_available} / {r.qty_initial}</span>
                : <span className="text-xs text-muted-foreground">—</span>,
        },
        {
            key: 'status', header: 'Status',
            render: r => <StatusBadge status={r.status} />,
        },
        {
            key: 'created_at', header: 'Received',
            render: r => <span className="text-xs text-muted-foreground">{formatDate(r.created_at)}</span>,
        },
        {
            key: 'actions', header: '', headerClass: 'text-right',
            render: r => (
                <button onClick={() => startEdit(r)}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
                    <Pencil className="h-3.5 w-3.5" />
                </button>
            ),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Barcodes" />
            <div className="flex flex-col gap-6 p-6">
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                        <QrCode className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Barcodes</h1>
                        <p className="text-sm text-muted-foreground">{dt.recordsTotal} total identifiers</p>
                    </div>
                </div>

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
                    searchPlaceholder="Search barcode, internal SN, or item..."
                    emptyIcon={<QrCode className="h-8 w-8" />}
                    emptyText="No barcodes found."
                    toolbar={
                        <select value={type} onChange={e => onType(e.target.value)}
                            className="rounded-lg border bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30">
                            <option value="">All Types</option>
                            <option value="serial">Serial</option>
                            <option value="batch">Batch</option>
                        </select>
                    }
                />
            </div>
        </AppLayout>
    );
}

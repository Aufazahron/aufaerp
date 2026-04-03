import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { DataTable, DtColumn } from '@/components/inventory/DataTable';
import { StatusBadge } from '@/components/inventory/StatusBadge';
import { useServerTable } from '@/hooks/useServerTable';
import { formatDate } from '@/lib/format';
import type { BreadcrumbItem } from '@/types';
import { Plus, Truck } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventory', href: '/inventory' },
    { title: 'Receiving', href: '/inventory/receiving' },
];

interface ReceivingRow {
    id: number;
    receiving_number: string;
    vendor: string | null;
    invoice_number: string | null;
    received_date: string;
    receiving_items_count: number;
    status: string;
}

export default function ReceivingIndex() {
    const [status, setStatus] = useState('');

    const dt = useServerTable<ReceivingRow>({
        url: '/inventory/receiving/data',
        initialOrderDir: 'desc',
        extraParams: { status },
    });

    function onStatus(v: string) {
        setStatus(v);
        dt.reload({ status: v });
    }

    const columns: DtColumn<ReceivingRow>[] = [
        {
            key: 'receiving_number', header: 'GR Number',
            cellClass: 'font-mono text-xs font-medium',
            render: r => r.receiving_number,
        },
        {
            key: 'vendor', header: 'Vendor',
            render: r => <span className="font-medium">{r.vendor ?? '—'}</span>,
        },
        {
            key: 'invoice_number', header: 'Invoice',
            render: r => <span className="text-muted-foreground">{r.invoice_number ?? '—'}</span>,
        },
        {
            key: 'received_date', header: 'Date',
            render: r => <span className="text-muted-foreground">{formatDate(r.received_date)}</span>,
        },
        {
            key: 'receiving_items_count', header: 'Lines',
            render: r => <span className="text-muted-foreground">{r.receiving_items_count} lines</span>,
        },
        {
            key: 'status', header: 'Status',
            render: r => <StatusBadge status={r.status} />,
        },
        {
            key: 'actions', header: '', headerClass: 'text-right',
            render: r => (
                <Link href={`/inventory/receiving/${r.id}`}
                    className="inline-flex items-center rounded-lg border px-3 py-1.5 text-xs hover:bg-muted transition-colors">
                    View
                </Link>
            ),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Receiving" />
            <div className="flex flex-col gap-6 p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Goods Receiving</h1>
                        <p className="text-sm text-muted-foreground mt-1">{dt.recordsTotal} total GRs</p>
                    </div>
                    <Link href="/inventory/receiving/create"
                        className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors">
                        <Plus className="h-4 w-4" /> New Receiving
                    </Link>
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
                    searchPlaceholder="Search GR number, invoice, or vendor..."
                    emptyIcon={<Truck className="h-8 w-8" />}
                    emptyText="No receivings yet."
                    toolbar={
                        <select value={status} onChange={e => onStatus(e.target.value)}
                            className="rounded-lg border bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30">
                            <option value="">All Statuses</option>
                            <option value="draft">Draft</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                    }
                />
            </div>
        </AppLayout>
    );
}

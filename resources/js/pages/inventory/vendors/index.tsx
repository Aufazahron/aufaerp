import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { DataTable, DtColumn } from '@/components/inventory/DataTable';
import { StatusBadge } from '@/components/inventory/StatusBadge';
import { useServerTable } from '@/hooks/useServerTable';
import type { BreadcrumbItem } from '@/types';
import { Plus, Pencil, Trash2, Building2, Check, X } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventory', href: '/inventory' },
    { title: 'Vendors', href: '/inventory/vendors' },
];

interface VendorRow {
    id: number;
    code: string;
    name: string;
    contact_person: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    is_active: boolean;
    receivings_count: number;
}

type VendorForm = {
    code: string; name: string; contact_person: string;
    email: string; phone: string; address: string; is_active: boolean;
};
const emptyForm: VendorForm = { code: '', name: '', contact_person: '', email: '', phone: '', address: '', is_active: true };

export default function VendorsIndex() {
    const [creating, setCreating] = useState(false);
    const [editing, setEditing]   = useState<number | null>(null);
    const [form, setForm]         = useState<VendorForm>(emptyForm);

    const dt = useServerTable<VendorRow>({
        url: '/inventory/vendors/data',
        initialOrderCol: 'name',
    });

    function startCreate() { setForm(emptyForm); setCreating(true); setEditing(null); }
    function startEdit(v: VendorRow) {
        setForm({ code: v.code, name: v.name, contact_person: v.contact_person ?? '',
                  email: v.email ?? '', phone: v.phone ?? '', address: v.address ?? '', is_active: v.is_active });
        setEditing(v.id); setCreating(false);
    }
    function cancel() { setCreating(false); setEditing(null); }

    function save() {
        const payload = { ...form, parent_id: null };
        if (creating) {
            router.post('/inventory/vendors', form, { onSuccess: () => { cancel(); dt.reload(); } });
        } else if (editing) {
            router.put(`/inventory/vendors/${editing}`, form, { onSuccess: () => { cancel(); dt.reload(); } });
        }
    }
    function destroy(v: VendorRow) {
        if (!confirm(`Delete vendor "${v.name}"?`)) return;
        router.delete(`/inventory/vendors/${v.id}`, { onSuccess: () => dt.reload() });
    }

    const inputClass = 'w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30';

    const columns: DtColumn<VendorRow>[] = [
        {
            key: 'code', header: 'Code', sortable: true,
            cellClass: 'font-mono text-xs font-medium',
            render: r => r.code,
        },
        {
            key: 'name', header: 'Name', sortable: true,
            render: r => <span className="font-medium">{r.name}</span>,
        },
        {
            key: 'contact', header: 'Contact',
            render: r => (
                <div className="text-xs text-muted-foreground">
                    {r.contact_person && <p>{r.contact_person}</p>}
                    {r.email && <p>{r.email}</p>}
                </div>
            ),
        },
        {
            key: 'receivings_count', header: 'GRs',
            render: r => <span className="text-muted-foreground">{r.receivings_count}</span>,
        },
        {
            key: 'is_active', header: 'Status',
            render: r => <StatusBadge status={r.is_active ? 'available' : 'scrap'} />,
        },
        {
            key: 'actions', header: '', headerClass: 'text-right',
            render: r => (
                <div className="flex items-center justify-end gap-1.5">
                    <button onClick={() => startEdit(r)}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
                        <Pencil className="h-4 w-4" />
                    </button>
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
            <Head title="Vendors" />
            <div className="flex flex-col gap-6 p-6 max-w-5xl">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Vendors</h1>
                        <p className="text-sm text-muted-foreground mt-1">{dt.recordsTotal} vendors registered</p>
                    </div>
                    <button onClick={startCreate}
                        className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors">
                        <Plus className="h-4 w-4" /> New Vendor
                    </button>
                </div>

                {/* Inline create / edit form */}
                {(creating || editing !== null) && (
                    <div className="rounded-xl border-2 border-primary/20 bg-primary/5 p-5 space-y-4">
                        <p className="text-sm font-semibold text-primary">{creating ? 'New Vendor' : 'Edit Vendor'}</p>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {([
                                ['code', 'Code *', 'VND-001'],
                                ['name', 'Name *', 'Vendor Co.'],
                                ['contact_person', 'Contact Person', 'John Doe'],
                                ['email', 'Email', 'vendor@example.com'],
                                ['phone', 'Phone', '+62-21-...'],
                                ['address', 'Address', 'City, Country'],
                            ] as [keyof VendorForm, string, string][]).map(([field, label, ph]) => (
                                <div key={field} className="space-y-1.5">
                                    <label className="text-sm font-medium">{label}</label>
                                    <input type="text" placeholder={ph} value={form[field] as string}
                                        onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))}
                                        className={inputClass} />
                                </div>
                            ))}
                        </div>
                        <div className="flex gap-2">
                            <button onClick={save}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors">
                                <Check className="h-4 w-4" /> Save
                            </button>
                            <button onClick={cancel}
                                className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-4 py-2 text-sm hover:bg-muted transition-colors">
                                <X className="h-4 w-4" /> Cancel
                            </button>
                        </div>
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
                    searchPlaceholder="Search vendor name, code, or email..."
                    emptyIcon={<Building2 className="h-8 w-8" />}
                    emptyText="No vendors yet."
                />
            </div>
        </AppLayout>
    );
}

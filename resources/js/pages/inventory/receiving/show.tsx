import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { StatusBadge } from '@/components/inventory/StatusBadge';
import { formatDate } from '@/lib/format';
import type { BreadcrumbItem, Location, Receiving, ReceivingItem } from '@/types';
import { CheckCircle, ArrowLeft, QrCode, Pencil, Check, X, MapPin, AlertCircle, Hash, Package } from 'lucide-react';
import axios from 'axios';

interface InventorySerial {
    id: number;
    internal_sn: string;
    external_sn: string | null;
    barcode: string | null;
    status: string;
    location?: { id: number; name: string } | null;
}

interface Props {
    receiving: Receiving & {
        receiving_items?: (ReceivingItem & {
            inventory_serials?: InventorySerial[];
        })[];
    };
    locations: Location[];
}

/* ── InlineText ─────────────────────────────────────────────────────── */
function InlineText({ value, placeholder, onSave, readOnly = false }: {
    value: string | null | undefined;
    placeholder?: string;
    onSave: (v: string) => Promise<string | void>;
    readOnly?: boolean;
}) {
    const [editing, setEditing] = useState(false);
    const [val,     setVal]     = useState(value ?? '');
    const [err,     setErr]     = useState('');
    const [saving,  setSaving]  = useState(false);

    if (readOnly || !editing) {
        return (
            <button onClick={() => { if (!readOnly) { setVal(value ?? ''); setEditing(true); } }}
                className={`group flex items-center gap-1.5 text-left ${readOnly ? 'cursor-default' : 'hover:opacity-80 cursor-pointer'}`}>
                <span className="font-mono text-xs">{value || <span className="italic text-muted-foreground/50">{placeholder ?? '—'}</span>}</span>
                {!readOnly && <Pencil className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />}
            </button>
        );
    }

    async function save() {
        setSaving(true); setErr('');
        const e = await onSave(val.trim()).catch(() => 'Save failed.');
        setSaving(false);
        if (e) { setErr(String(e)); return; }
        setEditing(false);
    }

    return (
        <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1">
                <input autoFocus value={val} onChange={e => setVal(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false); }}
                    className="rounded border bg-background px-2 py-0.5 text-xs font-mono w-44 focus:outline-none focus:ring-2 focus:ring-primary/40" />
                <button onClick={save} disabled={saving}
                    className="rounded p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors disabled:opacity-40">
                    <Check className="h-3 w-3" />
                </button>
                <button onClick={() => setEditing(false)} className="rounded p-1 text-muted-foreground hover:bg-muted transition-colors">
                    <X className="h-3 w-3" />
                </button>
            </div>
            {err && <span className="text-xs text-red-500 flex items-center gap-0.5"><AlertCircle className="h-3 w-3" />{err}</span>}
        </div>
    );
}

/* ── InlineSelect ───────────────────────────────────────────────────── */
function InlineSelect({ value, options, placeholder, onSave, readOnly = false }: {
    value: string | null | undefined;
    options: { id: string | number; label: string }[];
    placeholder?: string;
    onSave: (v: string | null) => Promise<void>;
    readOnly?: boolean;
}) {
    const [editing, setEditing] = useState(false);
    const [val,     setVal]     = useState(value ?? '');
    const [saving,  setSaving]  = useState(false);
    const label = options.find(o => String(o.id) === String(value ?? ''))?.label;

    if (readOnly || !editing) {
        return (
            <button onClick={() => { if (!readOnly) { setVal(value ?? ''); setEditing(true); } }}
                className={`group flex items-center gap-1.5 text-left ${readOnly ? 'cursor-default' : 'hover:opacity-80 cursor-pointer'}`}>
                <span className="text-xs text-muted-foreground">{label || <span className="italic opacity-50">{placeholder ?? '—'}</span>}</span>
                {!readOnly && <Pencil className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />}
            </button>
        );
    }

    async function save() {
        setSaving(true);
        await onSave(val || null);
        setSaving(false); setEditing(false);
    }

    return (
        <div className="flex items-center gap-1">
            <select autoFocus value={val} onChange={e => setVal(e.target.value)}
                className="rounded border bg-background px-2 py-0.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/40">
                <option value="">— {placeholder ?? 'none'} —</option>
                {options.map(o => <option key={o.id} value={String(o.id)}>{o.label}</option>)}
            </select>
            <button onClick={save} disabled={saving}
                className="rounded p-1 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 transition-colors disabled:opacity-40">
                <Check className="h-3 w-3" />
            </button>
            <button onClick={() => setEditing(false)} className="rounded p-1 text-muted-foreground hover:bg-muted transition-colors">
                <X className="h-3 w-3" />
            </button>
        </div>
    );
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

export default function ReceivingShow({ receiving, locations }: Props) {
    const isDraft = receiving.status === 'draft';
    const rid = receiving.id;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Inventory', href: '/inventory' },
        { title: 'Receiving', href: '/inventory/receiving' },
        { title: receiving.receiving_number, href: `/inventory/receiving/${rid}` },
    ];

    function confirmReceiving() {
        if (!confirm('Confirm this receiving? Serials and stock will be generated.')) return;
        router.post(`/inventory/receiving/${rid}/confirm`);
    }

    const locationOptions = locations.map(l => ({ id: l.id, label: l.name }));

    async function saveItemLocation(ri: ReceivingItem, locationId: string | null) {
        await axios.patch(`/inventory/receiving/${rid}/items/${ri.id}/location`, { location_id: locationId });
        router.reload({ only: ['receiving'] });
    }

    async function saveSerialBarcode(serial: InventorySerial, barcode: string): Promise<string | void> {
        try {
            await axios.patch(`/inventory/receiving/${rid}/serials/${serial.id}`, { barcode: barcode || null });
            router.reload({ only: ['receiving'] });
        } catch (e: any) { return e.response?.data?.message ?? 'Error saving.'; }
    }

    async function saveSerialExternalSn(serial: InventorySerial, sn: string): Promise<string | void> {
        try {
            await axios.patch(`/inventory/receiving/${rid}/serials/${serial.id}`, { external_sn: sn || null });
            router.reload({ only: ['receiving'] });
        } catch (e: any) { return e.response?.data?.message ?? 'Error saving.'; }
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={receiving.receiving_number} />
            <div className="flex flex-col gap-6 p-6 max-w-5xl">

                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold tracking-tight font-mono">{receiving.receiving_number}</h1>
                            <StatusBadge status={receiving.status} size="md" />
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                            {receiving.vendor?.name} · {formatDate(receiving.received_date)}
                            {receiving.invoice_number && ` · Invoice: ${receiving.invoice_number}`}
                        </p>
                        {isDraft && (
                            <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-amber-50 border border-amber-200 dark:bg-amber-900/20 dark:border-amber-800/40 px-2.5 py-1 text-xs text-amber-700 dark:text-amber-400">
                                <MapPin className="h-3 w-3" />
                                Draft — assign locations before confirming. Serials generated on confirm.
                            </p>
                        )}
                    </div>
                    <div className="flex items-center gap-3">
                        {isDraft && (
                            <button onClick={confirmReceiving}
                                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-emerald-700 transition-colors">
                                <CheckCircle className="h-4 w-4" /> Confirm & Generate Stock
                            </button>
                        )}
                        <Link href="/inventory/receiving" className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm hover:bg-muted transition-colors">
                            <ArrowLeft className="h-4 w-4" /> Back
                        </Link>
                    </div>
                </div>

                {receiving.notes && (
                    <div className="rounded-lg border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">{receiving.notes}</div>
                )}

                {/* Line Items */}
                <div className="space-y-4">
                    {receiving.receiving_items?.map(ri => (
                        <div key={ri.id} className="overflow-hidden rounded-xl border bg-card shadow-sm">
                            {/* Line header */}
                            <div className="flex items-center justify-between border-b bg-muted/40 px-5 py-3.5">
                                <div>
                                    <p className="font-semibold">{ri.item?.part_name}</p>
                                    <p className="text-xs text-muted-foreground font-mono mt-0.5">
                                        {ri.item?.part_number} · Qty: {ri.qty}
                                        {ri.item?.is_serialized ? ' · Serialized' : ' · Batch'}
                                    </p>
                                </div>
                                <div className="flex items-center gap-3">
                                    {/* Target location — editable in draft */}
                                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                                        <InlineSelect
                                            value={ri.location_id ? String(ri.location_id) : ''}
                                            options={locationOptions}
                                            placeholder="Default location"
                                            onSave={v => saveItemLocation(ri, v)}
                                            readOnly={!isDraft}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Draft view — no serials yet */}
                            {isDraft && ri.item?.is_serialized && (
                                <div className="px-5 py-4 text-sm text-muted-foreground flex items-center gap-2">
                                    <Package className="h-4 w-4 shrink-0" />
                                    <span>{ri.qty} serial{ri.qty !== 1 ? 's' : ''} will be auto-generated on confirm.</span>
                                </div>
                            )}

                            {/* Confirmed — show inventory_serials */}
                            {!isDraft && ri.item?.is_serialized && ri.inventory_serials && ri.inventory_serials.length > 0 && (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b bg-muted/20">
                                                <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground w-8">#</th>
                                                <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground">Internal SN</th>
                                                <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground">
                                                    External SN <span className="font-normal opacity-60">(editable)</span>
                                                </th>
                                                <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground">
                                                    Barcode <span className="font-normal opacity-60">(editable)</span>
                                                </th>
                                                <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {ri.inventory_serials.map((s, si) => (
                                                <tr key={s.id} className="hover:bg-muted/20 transition-colors">
                                                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{si + 1}</td>
                                                    <td className="px-4 py-2.5">
                                                        <div className="flex items-center gap-1.5">
                                                            <Hash className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                                            <span className="font-mono text-xs font-semibold">{s.internal_sn}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-2.5">
                                                        <InlineText
                                                            key={`esn-${s.id}-${s.external_sn}`}
                                                            value={s.external_sn}
                                                            placeholder="no external SN"
                                                            onSave={v => saveSerialExternalSn(s, v)}
                                                        />
                                                    </td>
                                                    <td className="px-4 py-2.5">
                                                        <div className="flex items-center gap-1.5">
                                                            <QrCode className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                                            <InlineText
                                                                key={`bc-${s.id}-${s.barcode}`}
                                                                value={s.barcode}
                                                                placeholder="no barcode"
                                                                onSave={v => saveSerialBarcode(s, v)}
                                                            />
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-2.5">
                                                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_COLORS[s.status] ?? 'bg-muted text-muted-foreground'}`}>
                                                            {s.status.replace('_', ' ')}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {/* Batch rows — unchanged */}
                            {!ri.item?.is_serialized && ri.inventory_batches && ri.inventory_batches.length > 0 && (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b bg-muted/20">
                                                <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground">Batch SN</th>
                                                <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground">Qty</th>
                                                <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground">Location</th>
                                                <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {ri.inventory_batches.map(b => (
                                                <tr key={b.id} className="hover:bg-muted/20 transition-colors">
                                                    <td className="px-4 py-2.5 font-mono text-xs">{b.internal_sn}</td>
                                                    <td className="px-4 py-2.5 text-xs">{b.qty_available} / {b.qty_initial}</td>
                                                    <td className="px-4 py-2.5 text-xs text-muted-foreground">{b.location?.name ?? '—'}</td>
                                                    <td className="px-4 py-2.5"><StatusBadge status={b.status} /></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}

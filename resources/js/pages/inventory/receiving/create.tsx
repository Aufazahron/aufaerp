import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, Item, Location, Vendor } from '@/types';
import { Plus, Trash2, Hash, ChevronDown, ChevronUp, QrCode, MapPin } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventory', href: '/inventory' },
    { title: 'Receiving', href: '/inventory/receiving' },
    { title: 'New', href: '/inventory/receiving/create' },
];

interface Props {
    vendors: Vendor[];
    items: Item[];
    locations: Location[];
}

type BarcodeMode = 'null' | 'auto' | 'assign';

interface SerialEntry {
    external_sn: string;
    barcode_mode: BarcodeMode;   // inherits from line if not overridden
    barcode_value: string;
}

interface LineItem {
    item_id: string;
    qty: number;
    location_id: string;
    barcode_mode: BarcodeMode;
    barcode_value: string;         // for batch assign
    serials: SerialEntry[];
    showSerials: boolean;
    showBarcodeOpts: boolean;
}

const defaultSerial = (): SerialEntry => ({ external_sn: '', barcode_mode: 'null', barcode_value: '' });
const defaultLine  = (): LineItem  => ({
    item_id: '', qty: 1, location_id: '',
    barcode_mode: 'null', barcode_value: '',
    serials: [], showSerials: false, showBarcodeOpts: false,
});

const barcodeModeLabel: Record<BarcodeMode, string> = {
    null:   'No Barcode',
    auto:   'Auto Generate',
    assign: 'Assign Manually',
};

const inputClass = 'w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50';
const selectClass = inputClass;

export default function ReceivingCreate({ vendors, items, locations }: Props) {
    const [header, setHeader] = useState({
        vendor_id: '', invoice_number: '',
        received_date: new Date().toISOString().split('T')[0], notes: '',
    });
    const [lines, setLines] = useState<LineItem[]>([]);
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    function getItem(id: string): Item | undefined { return items.find(i => String(i.id) === id); }

    function addLine() { setLines(p => [...p, defaultLine()]); }
    function removeLine(idx: number) { setLines(p => p.filter((_, i) => i !== idx)); }
    function updateLine<K extends keyof LineItem>(idx: number, field: K, value: LineItem[K]) {
        setLines(p => p.map((l, i) => i === idx ? { ...l, [field]: value } : l));
    }

    function onItemChange(idx: number, itemId: string) {
        const item = getItem(itemId);
        setLines(p => p.map((l, i) => i !== idx ? l : {
            ...l,
            item_id: itemId,
            serials: item?.is_serialized ? Array.from({ length: l.qty }, defaultSerial) : [],
        }));
    }

    function onQtyChange(idx: number, qty: number) {
        const q = Math.max(1, qty);
        const line = lines[idx];
        const item = getItem(line.item_id);
        setLines(p => p.map((l, i) => i !== idx ? l : {
            ...l, qty: q,
            serials: item?.is_serialized
                ? Array.from({ length: q }, (_, si) => l.serials[si] ?? defaultSerial())
                : [],
        }));
    }

    function updateSerial<K extends keyof SerialEntry>(lidx: number, sidx: number, field: K, val: SerialEntry[K]) {
        setLines(p => p.map((l, i) => {
            if (i !== lidx) return l;
            const s = [...l.serials];
            s[sidx] = { ...s[sidx], [field]: val };
            return { ...l, serials: s };
        }));
    }

    function submit(e: React.FormEvent) {
        e.preventDefault();
        setProcessing(true);
        const payload = {
            ...header,
            items: lines.map(l => ({
                item_id:      l.item_id,
                qty:          l.qty,
                location_id:  l.location_id || null,
                barcode_mode: l.barcode_mode,
                barcode_value: l.barcode_value || null,
                serials: getItem(l.item_id)?.is_serialized
                    ? l.serials.map(s => ({
                        external_sn:   s.external_sn || null,
                        barcode_mode:  s.barcode_mode,
                        barcode_value: s.barcode_value || null,
                    }))
                    : undefined,
            })),
        };
        router.post('/inventory/receiving', payload, {
            onError: errs => { setErrors(errs as any); setProcessing(false); },
            onFinish: () => setProcessing(false),
        });
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="New Receiving" />
            <div className="flex flex-col gap-6 p-6 max-w-4xl">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">New Receiving</h1>
                    <p className="text-sm text-muted-foreground mt-1">Create a goods receiving record from a vendor invoice.</p>
                </div>

                <form onSubmit={submit} className="space-y-5">
                    {/* Header */}
                    <div className="rounded-xl border bg-card p-6 shadow-sm space-y-5">
                        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Receiving Info</h2>
                        <div className="grid gap-5 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium">Vendor <span className="text-red-500">*</span></label>
                                <select value={header.vendor_id} onChange={e => setHeader(h => ({ ...h, vendor_id: e.target.value }))} className={selectClass}>
                                    <option value="">Select vendor...</option>
                                    {vendors.map(v => <option key={v.id} value={String(v.id)}>{v.code} — {v.name}</option>)}
                                </select>
                                {errors.vendor_id && <p className="text-xs text-red-500">{errors.vendor_id}</p>}
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium">Invoice Number</label>
                                <input type="text" placeholder="e.g. INV-2026-001" className={inputClass}
                                    value={header.invoice_number} onChange={e => setHeader(h => ({ ...h, invoice_number: e.target.value }))} />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium">Received Date <span className="text-red-500">*</span></label>
                                <input type="date" className={inputClass}
                                    value={header.received_date} onChange={e => setHeader(h => ({ ...h, received_date: e.target.value }))} />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium">Notes</label>
                                <input type="text" placeholder="Optional notes..." className={inputClass}
                                    value={header.notes} onChange={e => setHeader(h => ({ ...h, notes: e.target.value }))} />
                            </div>
                        </div>
                    </div>

                    {/* Line Items */}
                    <div className="rounded-xl border bg-card p-6 shadow-sm space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Items</h2>
                            <button type="button" onClick={addLine}
                                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-muted transition-colors">
                                <Plus className="h-3.5 w-3.5" /> Add Item
                            </button>
                        </div>

                        {lines.length === 0 && (
                            <div className="rounded-lg border-2 border-dashed py-10 text-center text-muted-foreground">
                                <p className="text-sm">No items added yet. Click "Add Item" to start.</p>
                            </div>
                        )}

                        <div className="space-y-3">
                            {lines.map((line, idx) => {
                                const selectedItem = getItem(line.item_id);
                                return (
                                    <div key={idx} className="rounded-xl border bg-muted/10 overflow-hidden">
                                        {/* Main row */}
                                        <div className="flex items-center gap-3 p-4">
                                            <span className="text-xs font-medium text-muted-foreground w-5 shrink-0">{idx + 1}</span>
                                            <div className="flex-1 grid gap-3 sm:grid-cols-12">
                                                {/* Item selector */}
                                                <div className="sm:col-span-5">
                                                    <select value={line.item_id} onChange={e => onItemChange(idx, e.target.value)} className={selectClass}>
                                                        <option value="">Select item...</option>
                                                        {items.map(it => <option key={it.id} value={String(it.id)}>[{it.part_number}] {it.part_name} ({it.is_serialized ? 'Serial' : 'Batch'})</option>)}
                                                    </select>
                                                </div>
                                                {/* Qty */}
                                                <div className="sm:col-span-2">
                                                    <input type="number" min="1" value={line.qty}
                                                        onChange={e => onQtyChange(idx, parseInt(e.target.value) || 1)}
                                                        placeholder="Qty" className={inputClass} />
                                                </div>
                                                {/* Location */}
                                                <div className="sm:col-span-3">
                                                    <div className="relative">
                                                        <MapPin className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                                                        <select value={line.location_id} onChange={e => updateLine(idx, 'location_id', e.target.value)}
                                                            className="w-full rounded-lg border bg-background pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
                                                            <option value="">Default location</option>
                                                            {locations.map(l => <option key={l.id} value={String(l.id)}>{l.name}</option>)}
                                                        </select>
                                                    </div>
                                                </div>
                                                {/* Barcode toggle */}
                                                <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
                                                    <button type="button"
                                                        onClick={() => updateLine(idx, 'showBarcodeOpts', !line.showBarcodeOpts)}
                                                        className="rounded-md p-1.5 text-xs text-muted-foreground hover:bg-muted transition-colors flex items-center gap-1">
                                                        <QrCode className="h-3.5 w-3.5" />
                                                        {line.showBarcodeOpts ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                                                    </button>
                                                    {selectedItem?.is_serialized && (
                                                        <button type="button"
                                                            onClick={() => updateLine(idx, 'showSerials', !line.showSerials)}
                                                            className="rounded-md p-1.5 text-xs text-muted-foreground hover:bg-muted transition-colors flex items-center gap-1">
                                                            <Hash className="h-3.5 w-3.5" />
                                                            SNs
                                                            {line.showSerials ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                                                        </button>
                                                    )}
                                                    <button type="button" onClick={() => removeLine(idx)}
                                                        className="rounded-md p-1.5 text-muted-foreground hover:bg-red-50 hover:text-red-600 transition-colors dark:hover:bg-red-950">
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Barcode options */}
                                        {line.showBarcodeOpts && (
                                            <div className="border-t bg-muted/10 px-4 py-3">
                                                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">
                                                    Barcode {selectedItem?.is_serialized ? '(default for all serials)' : ''}
                                                </p>
                                                <div className="flex flex-wrap items-center gap-3">
                                                    {(['null', 'auto', 'assign'] as BarcodeMode[]).map(mode => (
                                                        <label key={mode} className="flex items-center gap-1.5 cursor-pointer">
                                                            <input type="radio" name={`barcode_mode_${idx}`}
                                                                value={mode}
                                                                checked={line.barcode_mode === mode}
                                                                onChange={() => updateLine(idx, 'barcode_mode', mode)}
                                                                className="accent-primary" />
                                                            <span className="text-xs">{barcodeModeLabel[mode]}</span>
                                                        </label>
                                                    ))}
                                                    {line.barcode_mode === 'assign' && !selectedItem?.is_serialized && (
                                                        <input type="text" placeholder="Enter barcode value"
                                                            value={line.barcode_value}
                                                            onChange={e => updateLine(idx, 'barcode_value', e.target.value)}
                                                            className="rounded border bg-background px-2 py-1 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/40 w-52" />
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {/* Serial inputs */}
                                        {selectedItem?.is_serialized && line.showSerials && (
                                            <div className="border-t bg-muted/5 p-4">
                                                <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wider">
                                                    Serial Details ({line.qty} units)
                                                </p>
                                                <div className="space-y-2">
                                                    {line.serials.map((s, si) => (
                                                        <div key={si} className="flex items-center gap-2">
                                                            <span className="text-xs text-muted-foreground w-5 shrink-0">{si + 1}</span>
                                                            <input type="text" placeholder="External SN (optional)"
                                                                value={s.external_sn}
                                                                onChange={e => updateSerial(idx, si, 'external_sn', e.target.value)}
                                                                className="w-44 rounded border bg-background px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/40" />
                                                            {/* Per-serial barcode mode */}
                                                            <div className="flex items-center gap-2 border-l pl-2 ml-1">
                                                                {(['null', 'auto', 'assign'] as BarcodeMode[]).map(mode => (
                                                                    <label key={mode} className="flex items-center gap-1 cursor-pointer">
                                                                        <input type="radio"
                                                                            name={`serial_bc_${idx}_${si}`}
                                                                            value={mode}
                                                                            checked={s.barcode_mode === mode}
                                                                            onChange={() => updateSerial(idx, si, 'barcode_mode', mode)}
                                                                            className="accent-primary" />
                                                                        <span className="text-xs text-muted-foreground">{mode === 'null' ? 'No BC' : mode === 'auto' ? 'Auto' : 'Assign'}</span>
                                                                    </label>
                                                                ))}
                                                                {s.barcode_mode === 'assign' && (
                                                                    <input type="text" placeholder="Barcode value"
                                                                        value={s.barcode_value}
                                                                        onChange={e => updateSerial(idx, si, 'barcode_value', e.target.value)}
                                                                        className="w-40 rounded border bg-background px-2 py-1 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/40" />
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        {errors.items && <p className="text-xs text-red-500">{typeof errors.items === 'string' ? errors.items : 'Please add at least one item.'}</p>}
                    </div>

                    <div className="flex items-center gap-3">
                        <button type="submit" disabled={processing || lines.length === 0}
                            className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors disabled:opacity-50">
                            {processing ? 'Creating...' : 'Create Receiving (Draft)'}
                        </button>
                        <Link href="/inventory/receiving" className="rounded-lg border px-5 py-2 text-sm font-medium hover:bg-muted transition-colors">
                            Cancel
                        </Link>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}

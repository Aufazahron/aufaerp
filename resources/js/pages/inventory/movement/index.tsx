import { Head, useForm, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { StatusBadge } from '@/components/inventory/StatusBadge';
import { LocationBadge } from '@/components/inventory/LocationBadge';
import { LocationSelector } from '@/components/inventory/LocationSelector';
import { QuantityBadge } from '@/components/inventory/QuantityBadge';
import { formatDateTime } from '@/lib/format';
import type { BreadcrumbItem, StockMovement, Location, PaginatedData } from '@/types';
import { ArrowLeftRight, ScanLine, AlertTriangle } from 'lucide-react';
import axios from 'axios';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventory', href: '/inventory' },
    { title: 'Movements', href: '/inventory/movements' },
];

interface ScanPreview {
    type: 'serial' | 'batch';
    barcode: string;
    internal_sn: string;
    status: string;
    location_id: number | null;
    location: string | null;
    qty_available?: number;
    item: { part_name: string; part_number: string; uom: string };
    available_locations: { id: number; name: string; qty: number | null }[];
}

interface Props {
    movements: PaginatedData<StockMovement>;
    locations: Location[];
    filters?: { type?: string };
}

export default function MovementIndex({ movements, locations, filters = {} }: Props) {
    const [typeFilter, setTypeFilter] = useState(filters.type ?? '');
    const [scanBarcode, setScanBarcode] = useState('');
    const [preview, setPreview]         = useState<ScanPreview | null>(null);
    const [scanError, setScanError]     = useState<string | null>(null);

    const { data, setData, post, processing, errors, reset } = useForm({
        barcode:          '',
        from_location_id: '',
        to_location_id:   '',
        movement_type:    'transfer' as 'transfer' | 'usage' | 'scrap',
        qty:              '1',
        notes:            '',
    });

    async function doScan() {
        if (!scanBarcode.trim()) return;
        setScanError(null); setPreview(null);
        try {
            const res = await axios.post('/inventory/scan/lookup', { barcode: scanBarcode.trim() });
            const p: ScanPreview = res.data;
            setPreview(p);
            setData({ ...data, barcode: p.barcode, from_location_id: p.location_id ? String(p.location_id) : '', qty: '1' });
        } catch {
            setScanError('Barcode not found. Check and try again.');
        }
    }

    function submitMovement(e: React.FormEvent) {
        e.preventDefault();
        post('/inventory/movements', {
            onSuccess: () => { setScanBarcode(''); setPreview(null); reset(); },
        });
    }

    const needsFromLocation = preview && preview.available_locations.length > 1;

    const moveTypeConfig = {
        transfer: { label: 'Transfer', active: 'border-indigo-400 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-700' },
        usage:    { label: 'Usage',    active: 'border-violet-400 bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300 dark:border-violet-700' },
        scrap:    { label: 'Scrap',    active: 'border-red-400 bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700' },
    } as const;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Stock Movements" />
            <div className="flex flex-col gap-6 p-6">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Stock Movements</h1>
                    <p className="text-sm text-muted-foreground mt-1">Transfer, use, or scrap items via barcode scan.</p>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Movement Form */}
                    <div className="lg:col-span-1">
                        <div className="rounded-xl border bg-card shadow-sm">
                            <div className="border-b px-5 py-4">
                                <h2 className="text-sm font-semibold">Record Movement</h2>
                            </div>
                            <form onSubmit={submitMovement} className="p-5 space-y-4">
                                {/* Barcode */}
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium">Barcode <span className="text-red-500">*</span></label>
                                    <div className="flex gap-2">
                                        <div className="relative flex-1">
                                            <ScanLine className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <input type="text" placeholder="Scan barcode..."
                                                value={scanBarcode}
                                                onChange={e => setScanBarcode(e.target.value)}
                                                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), doScan())}
                                                className="w-full rounded-lg border bg-background pl-9 pr-3 py-2.5 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
                                        </div>
                                        <button type="button" onClick={doScan}
                                            className="rounded-lg border bg-background px-3 py-2.5 text-sm font-medium hover:bg-muted transition-colors">
                                            ↵
                                        </button>
                                    </div>
                                    {scanError && (
                                        <p className="flex items-center gap-1.5 text-xs text-red-500">
                                            <AlertTriangle className="h-3.5 w-3.5" /> {scanError}
                                        </p>
                                    )}
                                </div>

                                {/* Scan Preview */}
                                {preview && (
                                    <div className="rounded-lg border bg-primary/5 border-primary/20 p-3 space-y-2">
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <p className="text-sm font-semibold">{preview.item.part_name}</p>
                                                <p className="text-xs font-mono text-muted-foreground">{preview.item.part_number}</p>
                                            </div>
                                            <StatusBadge status={preview.status} />
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                            <span>📍 {preview.location ?? 'Unassigned'}</span>
                                            {preview.qty_available !== undefined && (
                                                <QuantityBadge qty={preview.qty_available} unit={preview.item.uom} size="sm" />
                                            )}
                                        </div>
                                        {preview.available_locations.length > 1 && (
                                            <div className="rounded-md border border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-900/20 px-2.5 py-2 text-xs text-amber-700 dark:text-amber-400">
                                                <strong>Multi-location item.</strong> Stock in {preview.available_locations.length} locations.
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* From Location */}
                                {preview && (
                                    <LocationSelector
                                        locations={locations}
                                        value={data.from_location_id}
                                        onChange={v => setData('from_location_id', v)}
                                        label="From Location"
                                        placeholder={needsFromLocation ? 'Select source...' : (preview.location ?? 'Unassigned')}
                                        disabled={!needsFromLocation}
                                        error={errors.from_location_id}
                                    />
                                )}

                                {/* Movement Type */}
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium">Movement Type <span className="text-red-500">*</span></label>
                                    <div className="grid grid-cols-3 gap-1.5">
                                        {(Object.keys(moveTypeConfig) as (keyof typeof moveTypeConfig)[]).map(t => (
                                            <button key={t} type="button"
                                                onClick={() => setData('movement_type', t)}
                                                className={`rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                                                    data.movement_type === t
                                                        ? moveTypeConfig[t].active
                                                        : 'border bg-background text-muted-foreground hover:bg-muted'
                                                }`}>
                                                {moveTypeConfig[t].label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <LocationSelector
                                    locations={locations}
                                    value={data.to_location_id}
                                    onChange={v => setData('to_location_id', v)}
                                    label="To Location"
                                    required
                                    error={errors.to_location_id}
                                />

                                {preview?.type === 'batch' && (
                                    <div className="space-y-1.5">
                                        <label className="text-sm font-medium">Quantity <span className="text-red-500">*</span></label>
                                        <input type="number" min="1" max={preview.qty_available ?? undefined}
                                            value={data.qty} onChange={e => setData('qty', e.target.value)}
                                            className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
                                        {errors.qty && <p className="text-xs text-red-500">{errors.qty}</p>}
                                    </div>
                                )}

                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium">Notes</label>
                                    <input type="text" placeholder="Optional..."
                                        value={data.notes} onChange={e => setData('notes', e.target.value)}
                                        className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30" />
                                </div>

                                <button type="submit"
                                    disabled={processing || !preview || !data.to_location_id}
                                    className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow hover:bg-primary/90 transition-colors disabled:opacity-40 flex items-center justify-center gap-2">
                                    <ArrowLeftRight className="h-4 w-4" />
                                    {processing ? 'Recording...' : 'Record Movement'}
                                </button>
                            </form>
                        </div>
                    </div>

                    {/* Movement Log */}
                    <div className="lg:col-span-2">
                        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
                            <div className="flex items-center justify-between border-b px-5 py-4">
                                <h2 className="text-sm font-semibold">Movement Log</h2>
                                <select value={typeFilter}
                                    onChange={e => { setTypeFilter(e.target.value); router.get('/inventory/movements', { type: e.target.value }, { preserveState: true, replace: true }); }}
                                    className="rounded-lg border bg-background px-3 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30">
                                    <option value="">All Types</option>
                                    <option value="receiving">Receiving</option>
                                    <option value="transfer">Transfer</option>
                                    <option value="usage">Usage</option>
                                    <option value="scrap">Scrap</option>
                                </select>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b bg-muted/40">
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Item</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Type</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">From → To</th>
                                            <th className="px-4 py-3 text-center text-xs font-semibold text-muted-foreground">Qty</th>
                                            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground">Date</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border/50">
                                        {movements.data.length === 0 && (
                                            <tr><td colSpan={5} className="px-4 py-10 text-center text-sm text-muted-foreground">No movements recorded.</td></tr>
                                        )}
                                        {movements.data.map(mv => (
                                            <tr key={mv.id} className="hover:bg-muted/30 transition-colors">
                                                <td className="px-4 py-3">
                                                    <p className="text-sm font-medium">{mv.item?.part_name}</p>
                                                    <p className="font-mono text-xs text-muted-foreground">{mv.item?.part_number}</p>
                                                </td>
                                                <td className="px-4 py-3"><StatusBadge status={mv.movement_type} /></td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-1.5">
                                                        <LocationBadge name={mv.from_location?.full_name ?? mv.from_location?.name ?? '—'} size="sm" />
                                                        <ArrowLeftRight className="h-3 w-3 text-muted-foreground/50" />
                                                        <LocationBadge location={mv.to_location} size="sm" />
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <QuantityBadge qty={mv.qty} size="sm" variant="default" />
                                                </td>
                                                <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                                                    {formatDateTime(mv.created_at)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            {movements.last_page > 1 && (
                                <div className="flex items-center justify-between border-t px-4 py-3">
                                    <p className="text-xs text-muted-foreground">Showing {movements.from}–{movements.to} of {movements.total}</p>
                                    <div className="flex gap-1">
                                        {movements.links.map((link, i) => (
                                            <Link key={i} href={link.url ?? '#'}
                                                className={`rounded px-3 py-1.5 text-xs transition-colors ${link.active ? 'bg-primary text-primary-foreground' : 'hover:bg-muted text-muted-foreground'} ${!link.url ? 'pointer-events-none opacity-30' : ''}`}
                                                dangerouslySetInnerHTML={{ __html: link.label }} />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}

import { Head } from '@inertiajs/react';
import { useState, useEffect } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Timeline } from '@/components/inventory/Timeline';
import { StatusBadge } from '@/components/inventory/StatusBadge';
import { LocationBadge } from '@/components/inventory/LocationBadge';
import { QuantityBadge } from '@/components/inventory/QuantityBadge';
import { formatDate } from '@/lib/format';
import type { BreadcrumbItem, StockMovement } from '@/types';
import { Search, Loader2, QrCode, Package, Hash, Building2, Calendar, Info } from 'lucide-react';
import axios from 'axios';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventory', href: '/inventory' },
    { title: 'Traceability', href: '/inventory/traceability' },
];

interface TraceSource {
    id: number;
    internal_sn: string;
    external_sn?: string;
    barcode: string;
    status: string;
    qty_initial?: number;
    qty_available?: number;
    location?: { id: number; name: string; full_name?: string; type: string };
    item: {
        part_name: string;
        part_number: string;
        is_serialized: boolean;
        category: { code: string; name: string };
        uom: { symbol: string };
    };
    receiving_item: {
        receiving: {
            receiving_number: string;
            received_date: string;
            invoice_number: string | null;
            vendor: { name: string };
        };
    };
}

interface CurrentLocation {
    id: number;
    name: string;
    qty: number;
}

interface TraceResult {
    type: 'serial' | 'batch';
    source: TraceSource;
    timeline: StockMovement[];
    currentLocations: CurrentLocation[];
}

export default function TraceabilityPage() {
    const [query, setQuery]     = useState('');
    const [result, setResult]   = useState<TraceResult | null>(null);
    const [error, setError]     = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const q = params.get('query');
        if (q) { setQuery(q); doLookup(q); }
    }, []);

    async function doLookup(q: string) {
        if (!q.trim()) return;
        setLoading(true); setError(null); setResult(null);
        try {
            const res = await axios.get('/inventory/traceability/lookup', { params: { query: q.trim() } });
            setResult(res.data);
        } catch (err: unknown) {
            if (axios.isAxiosError(err) && err.response?.status === 404) {
                setError(err.response.data?.error ?? 'No item found.');
            } else {
                setError('An error occurred. Please try again.');
            }
        } finally {
            setLoading(false);
        }
    }

    const src = result?.source;
    const rcv = src?.receiving_item?.receiving;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Traceability" />
            <div className="flex flex-col gap-6 p-6 max-w-4xl mx-auto">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Item Traceability</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        Search by <strong>barcode</strong>, <strong>internal SN</strong>, or <strong>external SN</strong>.
                    </p>
                </div>

                {/* Search */}
                <div className="flex gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <input
                            type="text" value={query}
                            onChange={e => setQuery(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && doLookup(query)}
                            placeholder="BC-20260401..., MCU-202604-0001, or vendor external SN"
                            className="w-full rounded-xl border-2 bg-background pl-10 pr-4 py-3.5 text-sm font-mono text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors"
                            autoFocus
                        />
                    </div>
                    <button onClick={() => doLookup(query)} disabled={!query.trim() || loading}
                        className="rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow hover:bg-primary/90 transition-colors disabled:opacity-40 flex items-center gap-2">
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                        Trace
                    </button>
                </div>

                {/* Hint */}
                <div className="flex items-start gap-2 rounded-lg border bg-primary/5 border-primary/20 px-4 py-3 text-xs text-muted-foreground">
                    <Info className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
                    <span>Supports barcode (BC-...), internal SN (MCU-202604-0001), or vendor external SN</span>
                </div>

                {/* Error */}
                {error && (
                    <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-5 py-4 text-sm text-destructive">
                        {error}
                    </div>
                )}

                {/* Result */}
                {result && src && (
                    <div className="space-y-5">
                        <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
                            <div className="flex items-start justify-between border-b bg-muted/40 px-5 py-4">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                            {result.type === 'serial' ? 'Serialized Item' : 'Batch Item'}
                                        </p>
                                        <StatusBadge status={src.status} />
                                    </div>
                                    <h2 className="text-lg font-bold">{src.item.part_name}</h2>
                                    <p className="text-sm font-mono text-muted-foreground">{src.item.part_number}</p>
                                </div>
                                <div className="flex flex-col items-end gap-1.5">
                                    {result.type === 'batch' && result.currentLocations.length > 0 ? (
                                        // Batch — show accurate per-location distribution from movement replay
                                        <div className="flex flex-wrap justify-end gap-1.5">
                                            {result.currentLocations.map(loc => (
                                                <span key={loc.id}
                                                    className="inline-flex items-center gap-1.5 rounded-lg border bg-muted/50 px-2.5 py-1 text-xs font-medium">
                                                    <span className="text-foreground">{loc.name}</span>
                                                    <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-primary font-semibold tabular-nums">
                                                        {loc.qty}
                                                    </span>
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        // Serial — single location_id is always accurate
                                        <LocationBadge name={src.location?.full_name ?? src.location?.name} size="md" />
                                    )}
                                </div>
                            </div>
                            <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
                                <InfoRow icon={QrCode}    label="Barcode"     value={src.barcode} mono />
                                <InfoRow icon={Hash}      label="Internal SN" value={src.internal_sn} mono />
                                {src.external_sn && <InfoRow icon={Hash} label="External SN" value={src.external_sn} mono />}
                                <InfoRow icon={Package}   label="Category"    value={`${src.item.category.code} — ${src.item.category.name}`} />
                                {result.type === 'batch' && (
                                    <div className="col-span-full flex items-center gap-4">
                                        <div>
                                            <p className="text-xs text-muted-foreground">Initial Qty</p>
                                            <QuantityBadge qty={src.qty_initial!} size="md" variant="default" />
                                        </div>
                                        <div>
                                            <p className="text-xs text-muted-foreground">Available Qty</p>
                                            <QuantityBadge qty={src.qty_available!} total={src.qty_initial} size="md" />
                                        </div>
                                    </div>
                                )}
                                <div className="col-span-full border-t pt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    <InfoRow icon={Building2} label="Vendor"    value={rcv?.vendor.name} />
                                    <InfoRow icon={Hash}      label="GR Number" value={rcv?.receiving_number} mono />
                                    <InfoRow icon={Calendar}  label="Received"  value={formatDate(rcv?.received_date)} />
                                    {rcv?.invoice_number && <InfoRow icon={Hash} label="Invoice" value={rcv.invoice_number} />}
                                </div>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
                                Movement History · {result.timeline.length} events
                            </h3>
                            <Timeline movements={result.timeline} />
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

function InfoRow({ icon: Icon, label, value, mono = false }: {
    icon: React.ElementType; label: string; value?: string | null; mono?: boolean;
}) {
    if (!value) return null;
    return (
        <div className="flex items-start gap-3">
            <div className="mt-0.5 rounded-md bg-muted p-1.5">
                <Icon className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
            <div>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className={`text-sm font-medium ${mono ? 'font-mono' : ''}`}>{value}</p>
            </div>
        </div>
    );
}

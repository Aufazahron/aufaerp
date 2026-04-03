import { Head } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { DataTable, DtColumn } from '@/components/inventory/DataTable';
import { useServerTable } from '@/hooks/useServerTable';
import type { BreadcrumbItem, Location } from '@/types';
import { Wrench, MapPin, LogIn, LogOut, Wrench as MaintIcon, ArrowRight, X, Check, Loader2 } from 'lucide-react';
import axios from 'axios';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventory', href: '/inventory' },
    { title: 'Assets', href: '/inventory/assets' },
];

interface AssetRow {
    id: number;
    internal_sn: string;
    external_sn: string | null;
    status: 'available' | 'in_use' | 'maintenance' | 'broken';
    location: { id: number; name: string } | null;
    item: { id: number; part_name: string; part_number: string; type: string } | null;
    created_at: string;
}

const STATUS_CFG: Record<string, { label: string; cls: string }> = {
    available:   { label: 'Available',   cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
    in_use:      { label: 'In Use',      cls: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400' },
    maintenance: { label: 'Maintenance', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
    broken:      { label: 'Broken',      cls: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400' },
};

/* ── tiny action modal ─────────────────────────────────────────────────── */
interface ActionModalProps {
    title: string;
    serial: AssetRow;
    locations: Location[];
    showLocation?: boolean;
    onConfirm: (locationId: string | null, notes: string) => Promise<void>;
    onClose: () => void;
}

function ActionModal({ title, serial, locations, showLocation = true, onConfirm, onClose }: ActionModalProps) {
    const [locationId, setLocationId] = useState(serial.location ? String(serial.location.id) : '');
    const [notes,      setNotes]      = useState('');
    const [saving,     setSaving]     = useState(false);

    async function submit() {
        setSaving(true);
        await onConfirm(locationId || null, notes);
        setSaving(false);
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
            <div className="w-full max-w-sm rounded-2xl border bg-card shadow-2xl p-6 mx-4" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-5">
                    <h3 className="font-semibold text-lg">{title}</h3>
                    <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-muted transition-colors"><X className="h-4 w-4" /></button>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                    <span className="font-mono font-semibold text-foreground">{serial.internal_sn}</span>
                    {serial.external_sn && <> · {serial.external_sn}</>}
                </p>
                {showLocation && (
                    <div className="space-y-1.5 mb-4">
                        <label className="text-sm font-medium">Target Location</label>
                        <select value={locationId} onChange={e => setLocationId(e.target.value)}
                            className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40">
                            <option value="">— keep current —</option>
                            {locations.map(l => <option key={l.id} value={String(l.id)}>{l.name}</option>)}
                        </select>
                    </div>
                )}
                <div className="space-y-1.5 mb-5">
                    <label className="text-sm font-medium">Notes <span className="text-muted-foreground">(optional)</span></label>
                    <textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Reason, reference..."
                        className="w-full rounded-lg border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/40" />
                </div>
                <div className="flex gap-3">
                    <button onClick={submit} disabled={saving}
                        className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50">
                        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                        Confirm
                    </button>
                    <button onClick={onClose} className="flex-1 rounded-lg border px-4 py-2 text-sm hover:bg-muted transition-colors">Cancel</button>
                </div>
            </div>
        </div>
    );
}

interface Props { locations: Location[] }

type ModalAction = 'checkout' | 'checkin' | 'move' | 'maintenance' | 'repair_done' | null;

export default function AssetsIndex({ locations }: Props) {
    const [status,       setStatus]       = useState('');
    const [activeSerial, setActiveSerial] = useState<AssetRow | null>(null);
    const [modalAction,  setModalAction]  = useState<ModalAction>(null);
    const [actionError,  setActionError]  = useState('');

    const dt = useServerTable<AssetRow>({
        url: '/inventory/assets/data',
        initialOrderCol: 'created_at',
        initialOrderDir: 'desc',
        extraParams: { status },
    });

    function openModal(serial: AssetRow, action: ModalAction) {
        setActiveSerial(serial);
        setModalAction(action);
        setActionError('');
    }

    async function performAction(locationId: string | null, notes: string) {
        if (!activeSerial || !modalAction) return;
        const urlMap: Record<string, string> = {
            checkout:    `/inventory/assets/${activeSerial.id}/checkout`,
            checkin:     `/inventory/assets/${activeSerial.id}/checkin`,
            move:        `/inventory/assets/${activeSerial.id}/move`,
            maintenance: `/inventory/assets/${activeSerial.id}/maintenance`,
            repair_done: `/inventory/assets/${activeSerial.id}/repair-done`,
        };
        const methodMap: Record<string, 'post' | 'patch'> = {
            checkout: 'post', checkin: 'post', maintenance: 'post', repair_done: 'post', move: 'patch',
        };
        try {
            await axios[methodMap[modalAction]](urlMap[modalAction], { location_id: locationId, notes });
            setActiveSerial(null);
            setModalAction(null);
            dt.reload();
        } catch (e: any) {
            setActionError(e.response?.data?.message ?? 'Action failed.');
        }
    }

    const columns: DtColumn<AssetRow>[] = [
        {
            key: 'internal_sn', header: 'Internal SN',
            render: r => <span className="font-mono text-xs font-semibold">{r.internal_sn}</span>,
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
            key: 'external_sn', header: 'Ext. SN',
            render: r => <span className="font-mono text-xs text-muted-foreground">{r.external_sn ?? '—'}</span>,
        },
        {
            key: 'status', header: 'Status',
            render: r => {
                const cfg = STATUS_CFG[r.status] ?? { label: r.status, cls: 'bg-muted text-muted-foreground' };
                return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${cfg.cls}`}>{cfg.label}</span>;
            },
        },
        {
            key: 'location', header: 'Location',
            render: r => r.location ? (
                <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="text-xs">{r.location.name}</span>
                </div>
            ) : <span className="text-xs text-muted-foreground/50 italic">unassigned</span>,
        },
        {
            key: 'actions', header: 'Actions', headerClass: 'text-right',
            render: r => (
                <div className="flex items-center justify-end gap-1.5 flex-wrap">
                    {r.status === 'available' && (
                        <button onClick={() => openModal(r, 'checkout')}
                            className="inline-flex items-center gap-1 rounded-md bg-violet-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-violet-700 transition-colors">
                            <LogOut className="h-3 w-3" /> Check Out
                        </button>
                    )}
                    {r.status === 'in_use' && (
                        <button onClick={() => openModal(r, 'checkin')}
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700 transition-colors">
                            <LogIn className="h-3 w-3" /> Check In
                        </button>
                    )}
                    {(r.status === 'maintenance' || r.status === 'broken') && (
                        <button onClick={() => openModal(r, 'repair_done')}
                            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700 transition-colors">
                            <Check className="h-3 w-3" /> Repair Done
                        </button>
                    )}
                    {r.status === 'available' && (
                        <button onClick={() => openModal(r, 'maintenance')}
                            className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium hover:bg-muted transition-colors">
                            <MaintIcon className="h-3 w-3" /> Maintenance
                        </button>
                    )}
                    <button onClick={() => openModal(r, 'move')}
                        className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium hover:bg-muted transition-colors">
                        <ArrowRight className="h-3 w-3" /> Move
                    </button>
                </div>
            ),
        },
    ];

    const statuses = ['', 'available', 'in_use', 'maintenance', 'broken'];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Assets" />
            {activeSerial && modalAction && (
                <ActionModal
                    title={{
                        checkout: 'Check Out Asset', checkin: 'Check In Asset',
                        move: 'Move Asset', maintenance: 'Send to Maintenance', repair_done: 'Mark Repair Done',
                    }[modalAction]}
                    serial={activeSerial}
                    locations={locations}
                    showLocation={['checkout', 'checkin', 'move', 'repair_done'].includes(modalAction)}
                    onConfirm={performAction}
                    onClose={() => { setActiveSerial(null); setModalAction(null); }}
                />
            )}

            <div className="flex flex-col gap-6 p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                            <Wrench className="h-6 w-6 text-amber-600" /> Assets
                        </h1>
                        <p className="text-sm text-muted-foreground mt-1">Non-consumable items tracked per unit</p>
                    </div>
                    {/* Summary chips */}
                    <div className="flex items-center gap-2 flex-wrap">
                        {Object.entries(STATUS_CFG).map(([s, cfg]) => (
                            <button key={s} onClick={() => { setStatus(s === status ? '' : s); dt.reload({ status: s === status ? '' : s }); }}
                                className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${status === s ? cfg.cls + ' ring-2 ring-offset-1 ring-current' : 'bg-background hover:bg-muted'}`}>
                                {cfg.label}
                            </button>
                        ))}
                        {status && (
                            <button onClick={() => { setStatus(''); dt.reload({ status: '' }); }}
                                className="rounded-full border px-3 py-1 text-xs font-medium hover:bg-muted transition-colors">
                                Clear
                            </button>
                        )}
                    </div>
                </div>

                {actionError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-sm text-red-600">
                        {actionError}
                    </div>
                )}

                <DataTable
                    columns={columns} rows={dt.rows} loading={dt.loading}
                    recordsTotal={dt.recordsTotal} recordsFiltered={dt.recordsFiltered}
                    search={dt.search} onSearch={dt.setSearch}
                    length={dt.length} onLength={dt.setLength}
                    orderCol={dt.orderCol} orderDir={dt.orderDir} onSort={dt.sort}
                    currentPage={dt.currentPage} totalPages={dt.totalPages} onPage={dt.goToPage}
                    start={dt.start} searchPlaceholder="Search SN, item name..."
                    emptyIcon={<Wrench className="h-8 w-8" />} emptyText="No assets found."
                />
            </div>
        </AppLayout>
    );
}

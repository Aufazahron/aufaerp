import { ScanResult } from '@/types';
import { StatusBadge } from './StatusBadge';
import { formatDate } from '@/lib/format';
import {
    Package,
    Hash,
    Calendar,
    Building2,
    MapPin,
    Layers,
    Tag,
} from 'lucide-react';

interface ScanResultCardProps {
    result: ScanResult;
}

function InfoRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string | number | null | undefined }) {
    if (!value && value !== 0) return null;
    return (
        <div className="flex items-start gap-3">
            <div className="mt-0.5 rounded-md bg-muted p-1.5">
                <Icon className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
            <div>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="text-sm font-medium">{value}</p>
            </div>
        </div>
    );
}

export function ScanResultCard({ result }: ScanResultCardProps) {
    return (
        <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
            {/* Header */}
            <div className="border-b bg-muted/40 px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                            {result.type === 'serial' ? 'Serialized Item' : 'Batch Item'}
                        </p>
                        <h3 className="mt-0.5 text-lg font-semibold">{result.item.part_name}</h3>
                        <p className="text-sm text-muted-foreground font-mono">{result.item.part_number}</p>
                    </div>
                    <StatusBadge status={result.status} size="md" />
                </div>
            </div>

            {/* Body */}
            <div className="grid gap-4 p-5 sm:grid-cols-2">
                <InfoRow icon={Tag}       label="Barcode"        value={result.barcode} />
                <InfoRow icon={Hash}      label="Internal SN"    value={result.internal_sn} />
                {result.external_sn && <InfoRow icon={Hash} label="External SN" value={result.external_sn} />}
                <InfoRow icon={Layers}    label="Category"       value={result.item.category} />
                <InfoRow icon={Package}   label="UoM"            value={result.item.uom} />
                <InfoRow icon={MapPin}    label="Location"       value={result.location ?? 'Unassigned'} />

                {result.type === 'batch' && (
                    <>
                        <InfoRow icon={Package} label="Initial Qty"    value={result.qty_initial} />
                        <InfoRow icon={Package} label="Available Qty"  value={result.qty_available} />
                    </>
                )}

                <div className="col-span-full border-t pt-4">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Receiving Info</p>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <InfoRow icon={Hash}      label="GR Number"      value={result.receiving.number} />
                        <InfoRow icon={Calendar}  label="Received Date"  value={formatDate(result.receiving.date)} />
                        <InfoRow icon={Building2} label="Vendor"         value={result.receiving.vendor} />
                        <InfoRow icon={Hash}      label="Invoice"        value={result.receiving.invoice} />
                    </div>
                </div>
            </div>
        </div>
    );
}

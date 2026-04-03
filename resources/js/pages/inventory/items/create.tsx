import { Head, useForm, Link } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem, ItemCategory, Uom } from '@/types';
import { Info, Package, Wrench, Box, Flame, RefreshCw } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventory', href: '/inventory' },
    { title: 'Items', href: '/inventory/items' },
    { title: 'Create', href: '/inventory/items/create' },
];

interface Props { categories: ItemCategory[]; uoms: Uom[] }

const inputCls = 'w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50';

type ItemType = 'part' | 'product' | 'tool';

// Sensible defaults per type
const TYPE_DEFAULTS: Record<ItemType, { is_serialized: '0' | '1'; is_consumable: '1' | '0' }> = {
    part:    { is_serialized: '0', is_consumable: '1' },
    product: { is_serialized: '1', is_consumable: '0' },
    tool:    { is_serialized: '1', is_consumable: '0' },
};

const TYPE_META: Record<ItemType, { label: string; icon: React.ElementType; description: string; color: string }> = {
    part:    { label: 'Part',    icon: Box,     description: 'Consumable component (resistor, IC, wire)', color: 'text-blue-600' },
    product: { label: 'Product', icon: Package, description: 'Finished goods — serialized, reusable',    color: 'text-violet-600' },
    tool:    { label: 'Tool',    icon: Wrench,  description: 'Equipment or tool — tracked per asset',    color: 'text-amber-600' },
};

export default function ItemCreate({ categories, uoms }: Props) {
    const { data, setData, post, processing, errors } = useForm({
        item_category_id: '',
        uom_id: '',
        part_name: '',
        part_number: '',
        type: 'part' as ItemType,
        is_serialized: '0',
        is_consumable: '1',
        description: '',
    });

    function onTypeChange(t: ItemType) {
        const defaults = TYPE_DEFAULTS[t];
        setData(prev => ({ ...prev, type: t, ...defaults }));
    }

    function submit(e: React.FormEvent) { e.preventDefault(); post('/inventory/items'); }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Create Item" />
            <div className="flex flex-col gap-6 p-6 max-w-2xl">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Create Item</h1>
                    <p className="text-sm text-muted-foreground mt-1">Add a new item to the master catalog.</p>
                </div>

                <form onSubmit={submit} className="space-y-5">
                    <div className="rounded-xl border bg-card p-6 shadow-sm space-y-5">
                        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Item Type</h2>

                        {/* Type selector */}
                        <div className="grid sm:grid-cols-3 gap-3">
                            {(Object.entries(TYPE_META) as [ItemType, typeof TYPE_META[ItemType]][]).map(([t, meta]) => {
                                const Icon = meta.icon;
                                const active = data.type === t;
                                return (
                                    <label key={t} className={`flex flex-col gap-2 rounded-xl border p-4 cursor-pointer transition-all ${active ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/40'}`}>
                                        <input type="radio" name="type" value={t} checked={active} onChange={() => onTypeChange(t)} className="sr-only" />
                                        <div className="flex items-center gap-2">
                                            <Icon className={`h-4 w-4 ${active ? meta.color : 'text-muted-foreground'}`} />
                                            <span className={`text-sm font-semibold ${active ? 'text-foreground' : 'text-muted-foreground'}`}>{meta.label}</span>
                                        </div>
                                        <p className="text-xs text-muted-foreground leading-relaxed">{meta.description}</p>
                                    </label>
                                );
                            })}
                        </div>
                        {errors.type && <p className="text-xs text-red-500">{errors.type}</p>}
                    </div>

                    <div className="rounded-xl border bg-card p-6 shadow-sm space-y-5">
                        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Item Details</h2>

                        <div className="grid gap-5 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium">Category <span className="text-red-500">*</span></label>
                                <select value={data.item_category_id} onChange={e => setData('item_category_id', e.target.value)} className={inputCls}>
                                    <option value="">Select category...</option>
                                    {categories.map(c => <option key={c.id} value={String(c.id)}>{c.code} — {c.name}</option>)}
                                </select>
                                {errors.item_category_id && <p className="text-xs text-red-500">{errors.item_category_id}</p>}
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium">Unit of Measure <span className="text-red-500">*</span></label>
                                <select value={data.uom_id} onChange={e => setData('uom_id', e.target.value)} className={inputCls}>
                                    <option value="">Select UoM...</option>
                                    {uoms.map(u => <option key={u.id} value={String(u.id)}>{u.name} ({u.symbol})</option>)}
                                </select>
                                {errors.uom_id && <p className="text-xs text-red-500">{errors.uom_id}</p>}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-medium">Part Name <span className="text-red-500">*</span></label>
                            <input type="text" placeholder="e.g. ESP32-WROOM-32E" value={data.part_name}
                                onChange={e => setData('part_name', e.target.value)} className={inputCls} />
                            {errors.part_name && <p className="text-xs text-red-500">{errors.part_name}</p>}
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-medium">Part Number <span className="text-red-500">*</span></label>
                            <input type="text" placeholder="e.g. MCU-ESP-0001" value={data.part_number}
                                onChange={e => setData('part_number', e.target.value.toUpperCase())}
                                className={`${inputCls} font-mono`} />
                            <div className="flex items-start gap-1.5 text-xs text-muted-foreground">
                                <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                                <span>Format: <code className="font-mono">[CAT]-[FAM]-[NNNN]</code></span>
                            </div>
                            {errors.part_number && <p className="text-xs text-red-500">{errors.part_number}</p>}
                        </div>

                        {/* Tracking options */}
                        <div className="grid sm:grid-cols-2 gap-4">
                            {/* Serialized */}
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Serial Tracking</label>
                                <div className="flex gap-3">
                                    {([['1', 'Per Unit (SN)'], ['0', 'Batch / Qty']] as [string, string][]).map(([val, label]) => (
                                        <label key={val} className={`flex-1 flex items-center justify-center gap-2 rounded-lg border py-2.5 text-xs font-medium cursor-pointer transition-colors ${data.is_serialized === val ? 'border-primary bg-primary/5 text-primary' : 'text-muted-foreground hover:bg-muted/50'}`}>
                                            <input type="radio" name="is_serialized" value={val} checked={data.is_serialized === val}
                                                onChange={() => setData('is_serialized', val)} className="sr-only" />
                                            {label}
                                        </label>
                                    ))}
                                </div>
                                {errors.is_serialized && <p className="text-xs text-red-500">{errors.is_serialized}</p>}
                            </div>

                            {/* Consumable */}
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Usage Behavior</label>
                                <div className="flex gap-3">
                                    <label className={`flex-1 flex items-center justify-center gap-2 rounded-lg border py-2.5 text-xs font-medium cursor-pointer transition-colors ${data.is_consumable === '1' ? 'border-primary bg-primary/5 text-primary' : 'text-muted-foreground hover:bg-muted/50'}`}>
                                        <input type="radio" name="is_consumable" value="1" checked={data.is_consumable === '1'}
                                            onChange={() => setData('is_consumable', '1')} className="sr-only" />
                                        <Flame className="h-3.5 w-3.5" /> Consumable
                                    </label>
                                    <label className={`flex-1 flex items-center justify-center gap-2 rounded-lg border py-2.5 text-xs font-medium cursor-pointer transition-colors ${data.is_consumable === '0' ? 'border-primary bg-primary/5 text-primary' : 'text-muted-foreground hover:bg-muted/50'}`}>
                                        <input type="radio" name="is_consumable" value="0" checked={data.is_consumable === '0'}
                                            onChange={() => setData('is_consumable', '0')} className="sr-only" />
                                        <RefreshCw className="h-3.5 w-3.5" /> Reusable
                                    </label>
                                </div>
                                {errors.is_consumable && <p className="text-xs text-red-500">{errors.is_consumable}</p>}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-medium">Description</label>
                            <textarea rows={3} placeholder="Optional description..." value={data.description}
                                onChange={e => setData('description', e.target.value)}
                                className={`${inputCls} resize-none`} />
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button type="submit" disabled={processing}
                            className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors disabled:opacity-50">
                            {processing ? 'Saving...' : 'Create Item'}
                        </button>
                        <Link href="/inventory/items" className="rounded-lg border px-5 py-2 text-sm font-medium hover:bg-muted transition-colors">Cancel</Link>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}

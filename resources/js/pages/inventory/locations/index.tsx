import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { StatusBadge } from '@/components/inventory/StatusBadge';
import { LocationBadge } from '@/components/inventory/LocationBadge';
import type { BreadcrumbItem, Location } from '@/types';
import { Plus, Pencil, Trash2, X, Check, ChevronRight, MapPin } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventory', href: '/inventory' },
    { title: 'Locations', href: '/inventory/locations' },
];

interface Props {
    locations: Location[];
    roots: Location[];
}

type LocForm = {
    parent_id: string; name: string; type: Location['type'];
    description: string; is_active: boolean;
};

const emptyForm: LocForm = { parent_id: '', name: '', type: 'warehouse', description: '', is_active: true };

export default function LocationsIndex({ locations, roots }: Props) {
    const [creating, setCreating] = useState(false);
    const [editing, setEditing]   = useState<number | null>(null);
    const [form, setForm]         = useState<LocForm>(emptyForm);

    const rootLocations = locations.filter(l => !l.parent_id);
    const childrenOf    = (id: number) => locations.filter(l => l.parent_id === id);

    function startCreate() { setForm(emptyForm); setCreating(true); setEditing(null); }
    function startEdit(loc: Location) {
        setForm({ parent_id: loc.parent_id ? String(loc.parent_id) : '', name: loc.name, type: loc.type, description: loc.description ?? '', is_active: loc.is_active });
        setEditing(loc.id); setCreating(false);
    }
    function cancel() { setCreating(false); setEditing(null); }

    function save() {
        const payload = { ...form, parent_id: form.parent_id || null };
        if (creating) router.post('/inventory/locations', payload, { onSuccess: cancel });
        else if (editing) router.put(`/inventory/locations/${editing}`, payload, { onSuccess: cancel });
    }

    function destroy(loc: Location) {
        if (!confirm(`Delete location "${loc.name}"?`)) return;
        router.delete(`/inventory/locations/${loc.id}`);
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Locations" />
            <div className="flex flex-col gap-6 p-6 max-w-4xl">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Locations</h1>
                        <p className="text-sm text-muted-foreground mt-1">{locations.length} locations · hierarchical structure supported</p>
                    </div>
                    <button onClick={startCreate}
                        className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors">
                        <Plus className="h-4 w-4" /> New Location
                    </button>
                </div>

                {creating && (
                    <LocationForm form={form} setForm={setForm} roots={roots} onSave={save} onCancel={cancel} title="New Location" />
                )}

                <div className="space-y-3">
                    {rootLocations.map(root => {
                        const kids = childrenOf(root.id);
                        return (
                            <div key={root.id} className="overflow-hidden rounded-xl border bg-card shadow-sm">
                                <LocationRow loc={root} onEdit={startEdit} onDelete={destroy}
                                    isEditing={editing === root.id}
                                    form={form} setForm={setForm}
                                    roots={roots.filter(r => r.id !== root.id)}
                                    onSave={save} onCancel={cancel} isRoot />
                                {kids.map(child => (
                                    <div key={child.id} className="border-t">
                                        <LocationRow loc={child} onEdit={startEdit} onDelete={destroy}
                                            isEditing={editing === child.id}
                                            form={form} setForm={setForm}
                                            roots={roots} onSave={save} onCancel={cancel} indent />
                                    </div>
                                ))}
                            </div>
                        );
                    })}

                    {locations.length === 0 && !creating && (
                        <div className="rounded-xl border border-dashed py-14 text-center text-muted-foreground">
                            <MapPin className="mx-auto h-8 w-8 mb-2 opacity-30" />
                            <p className="text-sm">No locations yet. Click "New Location" to add one.</p>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}

function LocationRow({ loc, onEdit, onDelete, isEditing, form, setForm, roots, onSave, onCancel, isRoot, indent }: {
    loc: Location; onEdit: (l: Location) => void; onDelete: (l: Location) => void;
    isEditing: boolean; form: LocForm; setForm: (f: LocForm) => void;
    roots: Location[]; onSave: () => void; onCancel: () => void;
    isRoot?: boolean; indent?: boolean;
}) {
    return (
        <>
            <div className={`flex items-center gap-3 px-4 py-3.5 ${isRoot ? 'bg-muted/40' : 'bg-card'} ${indent ? 'pl-10 border-l-2 border-primary/20' : ''}`}>
                {indent && <ChevronRight className="h-4 w-4 text-muted-foreground/40 shrink-0" />}
                {isRoot && <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className={`font-medium ${isRoot ? 'text-sm font-semibold' : 'text-sm'}`}>
                            {loc.name}
                        </span>
                        <LocationBadge location={loc} showType size="sm" />
                        <StatusBadge status={loc.is_active ? 'available' : 'scrap'} />
                        {(loc.total_items ?? 0) > 0 && (
                            <span className="text-xs text-muted-foreground">{loc.total_items} item types</span>
                        )}
                    </div>
                    {loc.description && <p className="text-xs text-muted-foreground mt-0.5 truncate">{loc.description}</p>}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                    <button onClick={() => onEdit(loc)}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
                        <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => onDelete(loc)}
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/30 transition-colors">
                        <Trash2 className="h-4 w-4" />
                    </button>
                </div>
            </div>

            {isEditing && (
                <LocationForm form={form} setForm={setForm} roots={roots}
                    onSave={onSave} onCancel={onCancel} title={`Editing: ${loc.name}`} inline />
            )}
        </>
    );
}

function LocationForm({ form, setForm, roots, onSave, onCancel, title, inline }: {
    form: LocForm; setForm: (f: LocForm) => void; roots: Location[];
    onSave: () => void; onCancel: () => void; title: string; inline?: boolean;
}) {
    const containerClass = inline
        ? 'border-t bg-primary/5 px-5 py-4'
        : 'rounded-xl border-2 border-primary/20 bg-primary/5 p-5';

    const inputClass = 'w-full rounded-lg border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30';

    return (
        <div className={containerClass + ' space-y-4'}>
            <p className="text-sm font-semibold text-primary">{title}</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                    <label className="text-sm font-medium">Parent Location</label>
                    <select value={form.parent_id} onChange={e => setForm({ ...form, parent_id: e.target.value })} className={inputClass}>
                        <option value="">(None — root location)</option>
                        {roots.map(r => <option key={r.id} value={String(r.id)}>{r.name}</option>)}
                    </select>
                </div>
                <div className="space-y-1.5">
                    <label className="text-sm font-medium">Name <span className="text-red-500">*</span></label>
                    <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                        placeholder="e.g. Rak A1" className={inputClass} />
                </div>
                <div className="space-y-1.5">
                    <label className="text-sm font-medium">Type <span className="text-red-500">*</span></label>
                    <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value as LocForm['type'] })} className={inputClass}>
                        {(['warehouse', 'manufacturing', 'scrap', 'customer'] as const).map(t => (
                            <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                        ))}
                    </select>
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-sm font-medium">Description</label>
                    <input type="text" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
                        placeholder="Optional..." className={inputClass} />
                </div>
            </div>
            <div className="flex gap-2">
                <button onClick={onSave}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors">
                    <Check className="h-4 w-4" /> Save
                </button>
                <button onClick={onCancel}
                    className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-4 py-2 text-sm hover:bg-muted transition-colors">
                    <X className="h-4 w-4" /> Cancel
                </button>
            </div>
        </div>
    );
}

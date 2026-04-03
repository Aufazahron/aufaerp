import type { Location } from '@/types';
import { ChevronDown, MapPin } from 'lucide-react';

interface LocationSelectorProps {
    locations: Location[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    label?: string;
    required?: boolean;
    error?: string;
    filterTypes?: Location['type'][];
    disabled?: boolean;
}

export function LocationSelector({
    locations,
    value,
    onChange,
    placeholder = 'Select location...',
    label,
    required,
    error,
    filterTypes,
    disabled,
}: LocationSelectorProps) {
    const filtered   = filterTypes ? locations.filter(l => filterTypes.includes(l.type)) : locations;
    const roots      = filtered.filter(l => !l.parent_id);
    const childrenOf = (id: number) => filtered.filter(l => l.parent_id === id);

    return (
        <div className="space-y-1.5">
            {label && (
                <label className="block text-sm font-medium text-foreground">
                    {label} {required && <span className="text-red-500">*</span>}
                </label>
            )}
            <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <select
                    value={value}
                    onChange={e => onChange(e.target.value)}
                    disabled={disabled}
                    className="w-full appearance-none rounded-lg border bg-background pl-9 pr-9 py-2.5 text-sm text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <option value="">{placeholder}</option>
                    {roots.map(root => {
                        const kids = childrenOf(root.id);
                        return kids.length > 0 ? (
                            <optgroup key={root.id} label={root.name}>
                                <option value={String(root.id)}>{root.name} (parent)</option>
                                {kids.map(child => (
                                    <option key={child.id} value={String(child.id)}>
                                        {'  ↳ ' + child.name}
                                    </option>
                                ))}
                            </optgroup>
                        ) : (
                            <option key={root.id} value={String(root.id)}>{root.name}</option>
                        );
                    })}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            </div>
            {error && <p className="text-xs text-red-500">{error}</p>}
        </div>
    );
}

import { LucideIcon } from 'lucide-react';

interface StatsCardProps {
    title: string;
    value: string | number;
    subtitle?: string;
    icon: LucideIcon;
    color?: 'blue' | 'green' | 'amber' | 'red' | 'purple' | 'indigo';
}

const colorMap = {
    blue:   { bg: 'bg-blue-500/10',   icon: 'text-blue-500',   border: 'border-blue-500/20' },
    green:  { bg: 'bg-emerald-500/10', icon: 'text-emerald-500', border: 'border-emerald-500/20' },
    amber:  { bg: 'bg-amber-500/10',  icon: 'text-amber-500',  border: 'border-amber-500/20' },
    red:    { bg: 'bg-red-500/10',    icon: 'text-red-500',    border: 'border-red-500/20' },
    purple: { bg: 'bg-purple-500/10', icon: 'text-purple-500', border: 'border-purple-500/20' },
    indigo: { bg: 'bg-indigo-500/10', icon: 'text-indigo-500', border: 'border-indigo-500/20' },
};

export function StatsCard({ title, value, subtitle, icon: Icon, color = 'blue' }: StatsCardProps) {
    const c = colorMap[color];
    return (
        <div className={`rounded-xl border ${c.border} bg-card p-5 shadow-sm transition-shadow hover:shadow-md`}>
            <div className="flex items-start justify-between">
                <div className="space-y-1">
                    <p className="text-sm font-medium text-muted-foreground">{title}</p>
                    <p className="text-3xl font-bold tracking-tight">{value}</p>
                    {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
                </div>
                <div className={`rounded-lg p-2.5 ${c.bg}`}>
                    <Icon className={`h-5 w-5 ${c.icon}`} />
                </div>
            </div>
        </div>
    );
}

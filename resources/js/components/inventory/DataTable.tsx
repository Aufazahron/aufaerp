import { ReactNode } from 'react';
import { ChevronUp, ChevronDown, ChevronsUpDown, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';

export interface DtColumn<T> {
    key: string;
    header: ReactNode;
    sortable?: boolean;
    headerClass?: string;
    cellClass?: string;
    render: (row: T, index: number) => ReactNode;
}

interface DataTableProps<T> {
    columns: DtColumn<T>[];
    rows: T[];
    loading: boolean;
    recordsTotal: number;
    recordsFiltered: number;
    search: string;
    onSearch: (v: string) => void;
    length: number;
    onLength: (v: number) => void;
    orderCol: string;
    orderDir: 'asc' | 'desc';
    onSort: (col: string) => void;
    currentPage: number;
    totalPages: number;
    onPage: (p: number) => void;
    start: number;
    searchPlaceholder?: string;
    toolbar?: ReactNode;
    emptyIcon?: ReactNode;
    emptyText?: string;
}

export function DataTable<T>({
    columns, rows, loading,
    recordsTotal, recordsFiltered,
    search, onSearch,
    length, onLength,
    orderCol, orderDir, onSort,
    currentPage, totalPages, onPage, start,
    searchPlaceholder = 'Search...',
    toolbar,
    emptyIcon,
    emptyText = 'No records found.',
}: DataTableProps<T>) {

    const SortIcon = ({ col }: { col: string }) => {
        if (col !== orderCol) return <ChevronsUpDown className="h-3.5 w-3.5 opacity-30" />;
        return orderDir === 'asc'
            ? <ChevronUp className="h-3.5 w-3.5 text-primary" />
            : <ChevronDown className="h-3.5 w-3.5 text-primary" />;
    };

    const pageStart = rows.length === 0 ? 0 : start + 1;
    const pageEnd   = start + rows.length;

    // Generate page numbers to show
    const pages: (number | '...')[] = [];
    if (totalPages <= 7) {
        for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
        pages.push(1);
        if (currentPage > 3) pages.push('...');
        for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) pages.push(i);
        if (currentPage < totalPages - 2) pages.push('...');
        pages.push(totalPages);
    }

    return (
        <div className="flex flex-col gap-4">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Show</span>
                    <select
                        value={length}
                        onChange={e => onLength(Number(e.target.value))}
                        className="rounded-lg border bg-background px-2 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                    >
                        {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                    <span className="text-sm text-muted-foreground">entries</span>
                </div>

                <div className="flex items-center gap-3">
                    {toolbar}
                    <div className="relative">
                        <input
                            type="text"
                            value={search}
                            onChange={e => onSearch(e.target.value)}
                            placeholder={searchPlaceholder}
                            className="w-56 rounded-lg border bg-background pl-3 pr-8 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                        />
                        {loading && <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin text-muted-foreground" />}
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b bg-muted/40">
                                {columns.map(col => (
                                    <th key={col.key}
                                        className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap ${col.sortable ? 'cursor-pointer select-none hover:text-foreground transition-colors' : ''} ${col.headerClass ?? ''}`}
                                        onClick={() => col.sortable && onSort(col.key)}
                                    >
                                        <div className="flex items-center gap-1.5">
                                            {col.header}
                                            {col.sortable && <SortIcon col={col.key} />}
                                        </div>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                            {loading && rows.length === 0 && (
                                <tr>
                                    <td colSpan={columns.length} className="px-4 py-12 text-center">
                                        <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground/40" />
                                    </td>
                                </tr>
                            )}
                            {!loading && rows.length === 0 && (
                                <tr>
                                    <td colSpan={columns.length} className="px-4 py-14 text-center">
                                        {emptyIcon && <div className="mb-2 flex justify-center opacity-30">{emptyIcon}</div>}
                                        <p className="text-sm text-muted-foreground">{emptyText}</p>
                                    </td>
                                </tr>
                            )}
                            {rows.map((row, i) => (
                                <tr key={i} className={`transition-colors ${loading ? 'opacity-50' : 'hover:bg-muted/30'}`}>
                                    {columns.map(col => (
                                        <td key={col.key} className={`px-4 py-3 ${col.cellClass ?? ''}`}>
                                            {col.render(row, i)}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 bg-muted/20">
                    <p className="text-xs text-muted-foreground">
                        {recordsFiltered === 0
                            ? 'No records'
                            : <>Showing <strong>{pageStart}–{pageEnd}</strong> of <strong>{recordsFiltered.toLocaleString()}</strong>{recordsFiltered !== recordsTotal && <> (filtered from {recordsTotal.toLocaleString()})</>}</>
                        }
                    </p>
                    {totalPages > 1 && (
                        <div className="flex items-center gap-1">
                            <button onClick={() => onPage(currentPage - 1)} disabled={currentPage === 1}
                                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted disabled:opacity-30 transition-colors">
                                <ChevronLeft className="h-4 w-4" />
                            </button>
                            {pages.map((p, i) =>
                                p === '...'
                                    ? <span key={`e${i}`} className="px-1.5 text-muted-foreground text-xs">…</span>
                                    : <button key={p} onClick={() => onPage(p as number)}
                                        className={`min-w-[2rem] rounded-md px-2 py-1 text-xs font-medium transition-colors ${currentPage === p ? 'bg-primary text-primary-foreground' : 'hover:bg-muted text-muted-foreground'}`}>
                                        {p}
                                    </button>
                            )}
                            <button onClick={() => onPage(currentPage + 1)} disabled={currentPage === totalPages}
                                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted disabled:opacity-30 transition-colors">
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

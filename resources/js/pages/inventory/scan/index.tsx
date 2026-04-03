import { Head } from '@inertiajs/react';
import { useState, useRef, useEffect } from 'react';
import AppLayout from '@/layouts/app-layout';
import { ScanResultCard } from '@/components/inventory/ScanResultCard';
import type { BreadcrumbItem, ScanResult } from '@/types';
import { ScanLine, X, Loader2 } from 'lucide-react';
import axios from 'axios';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventory', href: '/inventory' },
    { title: 'Scan', href: '/inventory/scan' },
];

export default function ScanPage() {
    const [barcode, setBarcode] = useState('');
    const [result, setResult] = useState<ScanResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    async function lookup(bc: string) {
        if (!bc.trim()) return;
        setLoading(true);
        setError(null);
        setResult(null);

        try {
            const res = await axios.post('/inventory/scan/lookup', { barcode: bc.trim() });
            setResult(res.data);
        } catch (err: unknown) {
            if (axios.isAxiosError(err) && err.response?.status === 404) {
                setError('Barcode not found. Please check and try again.');
            } else {
                setError('An error occurred. Please try again.');
            }
        } finally {
            setLoading(false);
        }
    }

    function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
        if (e.key === 'Enter') {
            lookup(barcode);
        }
    }

    function clear() {
        setBarcode('');
        setResult(null);
        setError(null);
        inputRef.current?.focus();
    }

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Barcode Scan" />
            <div className="flex flex-col gap-6 p-6 max-w-2xl mx-auto">
                {/* Header */}
                <div className="text-center">
                    <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-primary/10 mb-4">
                        <ScanLine className="h-7 w-7 text-primary" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight">Barcode Scanner</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        Scan or type a barcode to retrieve full item information.
                    </p>
                </div>

                {/* Input */}
                <div className="relative">
                    <ScanLine className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={barcode}
                        onChange={e => setBarcode(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Scan or type barcode, then press Enter..."
                        className="w-full rounded-xl border-2 bg-background pl-12 pr-12 py-4 text-base font-mono focus:outline-none focus:border-primary transition-colors"
                        autoFocus
                        autoComplete="off"
                    />
                    {barcode && (
                        <button onClick={clear}
                            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full p-1 hover:bg-muted transition-colors">
                            <X className="h-4 w-4 text-muted-foreground" />
                        </button>
                    )}
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={() => lookup(barcode)}
                        disabled={!barcode.trim() || loading}
                        className="flex-1 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Looking up...</> : 'Lookup Barcode'}
                    </button>
                    {(result || error) && (
                        <button onClick={clear}
                            className="rounded-xl border px-4 py-3 text-sm font-medium hover:bg-muted transition-colors">
                            Clear
                        </button>
                    )}
                </div>

                {/* Error */}
                {error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/20 px-5 py-4 text-sm text-red-700 dark:text-red-400">
                        {error}
                    </div>
                )}

                {/* Result */}
                {result && <ScanResultCard result={result} />}
            </div>
        </AppLayout>
    );
}

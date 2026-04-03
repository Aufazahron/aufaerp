import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';

export interface DtResponse<T> {
    draw: number;
    recordsTotal: number;
    recordsFiltered: number;
    data: T[];
}

interface Options {
    url: string;
    initialLength?: number;
    initialOrderCol?: string;
    initialOrderDir?: 'asc' | 'desc';
    debounceMs?: number;
    extraParams?: Record<string, string | number>;
}

export function useServerTable<T>({
    url,
    initialLength   = 25,
    initialOrderCol = '',
    initialOrderDir = 'asc',
    debounceMs      = 350,
    extraParams     = {},
}: Options) {
    const [rows, setRows]                   = useState<T[]>([]);
    const [recordsTotal, setRecordsTotal]   = useState(0);
    const [recordsFiltered, setFiltered]    = useState(0);
    const [loading, setLoading]             = useState(true);
    const [search, setSearchState]          = useState('');
    const [start, setStart]                 = useState(0);
    const [length, setLength]               = useState(initialLength);
    const [orderCol, setOrderCol]           = useState(initialOrderCol);
    const [orderDir, setOrderDir]           = useState<'asc' | 'desc'>(initialOrderDir);

    const drawRef    = useRef(0);
    const timerRef   = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const extraRef   = useRef(extraParams);
    extraRef.current = extraParams;

    const fetch = useCallback(async (params: {
        draw: number; start: number; length: number; search: string;
        order_col: string; order_dir: string; extra: Record<string, string | number>;
    }) => {
        setLoading(true);
        try {
            const res = await axios.get<DtResponse<T>>(url, {
                params: { draw: params.draw, start: params.start, length: params.length,
                          search: params.search, order_col: params.order_col,
                          order_dir: params.order_dir, ...params.extra },
            });
            if (res.data.draw === params.draw) {
                setRows(res.data.data);
                setRecordsTotal(res.data.recordsTotal);
                setFiltered(res.data.recordsFiltered);
            }
        } catch (_e) {
            // silent
        } finally {
            setLoading(false);
        }
    }, [url]);

    // Trigger on pagination / sort changes
    useEffect(() => {
        drawRef.current++;
        fetch({ draw: drawRef.current, start, length, search, order_col: orderCol, order_dir: orderDir, extra: extraRef.current });
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [start, length, orderCol, orderDir]);

    function setSearch(val: string) {
        setSearchState(val);
        setStart(0);
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
            drawRef.current++;
            fetch({ draw: drawRef.current, start: 0, length, search: val, order_col: orderCol, order_dir: orderDir, extra: extraRef.current });
        }, debounceMs);
    }

    function reload(extra?: Record<string, string | number>) {
        const merged = { ...extraRef.current, ...extra };
        drawRef.current++;
        setStart(0);
        fetch({ draw: drawRef.current, start: 0, length, search, order_col: orderCol, order_dir: orderDir, extra: merged });
    }

    function sort(col: string) {
        if (col === orderCol) setOrderDir(d => d === 'asc' ? 'desc' : 'asc');
        else { setOrderCol(col); setOrderDir('asc'); }
        setStart(0);
    }

    function goToPage(page: number) { setStart(Math.max(0, page - 1) * length); }

    const currentPage  = Math.floor(start / length) + 1;
    const totalPages   = Math.max(1, Math.ceil(recordsFiltered / length));

    return {
        rows, loading, recordsTotal, recordsFiltered,
        search, setSearch,
        start, length, setLength,
        orderCol, orderDir, sort,
        currentPage, totalPages, goToPage,
        reload,
    };
}

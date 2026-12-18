import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';

export function usePagination<T>(items: T[], defaultPageSize = 10) {
    const [rawPage, setRawPage] = useState(1);
    const [pageSize, setPageSizeState] = useState(defaultPageSize);

    const totalItems = items.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const page = Math.min(Math.max(1, rawPage), totalPages);

    const paginatedItems = useMemo(() => {
        const start = (page - 1) * pageSize;
        return items.slice(start, start + pageSize);
    }, [items, page, pageSize]);

    const startIndex = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
    const endIndex = Math.min(page * pageSize, totalItems);

    const setPage = (next: number) => {
        setRawPage(Math.min(Math.max(1, next), totalPages));
    };

    const setPageSize = (nextSize: number) => {
        setPageSizeState(nextSize);
        setRawPage(1);
    };

    return {
        page,
        pageSize,
        totalItems,
        totalPages,
        startIndex,
        endIndex,
        paginatedItems,
        setPage,
        setPageSize,
    };
}

interface PaginationBarProps {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    startIndex: number;
    endIndex: number;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
    pageSizeOptions?: number[];
}

export function PaginationBar({
    page,
    pageSize,
    totalItems,
    totalPages,
    startIndex,
    endIndex,
    onPageChange,
    onPageSizeChange,
    pageSizeOptions = [10, 25, 50],
}: PaginationBarProps) {
    if (totalItems === 0) return null;

    const getVisiblePages = (): (number | 'ellipsis')[] => {
        if (totalPages <= 5) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }
        const pages: (number | 'ellipsis')[] = [1];
        if (page > 3) pages.push('ellipsis');
        const start = Math.max(2, page - 1);
        const end = Math.min(totalPages - 1, page + 1);
        for (let p = start; p <= end; p++) pages.push(p);
        if (page < totalPages - 2) pages.push('ellipsis');
        pages.push(totalPages);
        return pages;
    };

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-outline-variant text-xs">
            <div className="flex flex-wrap items-center gap-3 text-on-surface-variant">
                <span>
                    Menampilkan <strong className="font-mono text-on-surface">{startIndex}–{endIndex}</strong> dari{' '}
                    <strong className="font-mono text-on-surface">{totalItems}</strong> data
                </span>
                <label className="inline-flex items-center gap-1.5">
                    <span>Baris:</span>
                    <select
                        value={pageSize}
                        onChange={(e) => onPageSizeChange(Number(e.target.value))}
                        className="px-2 py-1 rounded-md border border-outline-variant bg-surface-lowest font-mono text-xs text-on-surface focus:border-primary focus:outline-none"
                    >
                        {pageSizeOptions.map((opt) => (
                            <option key={opt} value={opt}>
                                {opt}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <div className="flex items-center gap-1">
                <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => onPageChange(page - 1)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface-lowest font-semibold text-on-surface hover:bg-surface-low disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Sebelumnya</span>
                </button>

                {getVisiblePages().map((p, idx) =>
                    p === 'ellipsis' ? (
                        <span key={`el-${idx}`} className="px-2 text-outline">
                            …
                        </span>
                    ) : (
                        <button
                            key={p}
                            type="button"
                            onClick={() => onPageChange(p)}
                            className={`min-w-7 h-7 px-2 rounded-lg font-mono font-semibold transition-colors ${
                                p === page
                                    ? 'bg-primary text-on-primary'
                                    : 'border border-outline-variant bg-surface-lowest text-on-surface hover:bg-surface-low'
                            }`}
                        >
                            {p}
                        </button>
                    )
                )}

                <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => onPageChange(page + 1)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface-lowest font-semibold text-on-surface hover:bg-surface-low disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    <span className="hidden sm:inline">Berikutnya</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                </button>
            </div>
        </div>
    );
}

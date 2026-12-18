import { AlertTriangle, CheckCircle2, Package, TrendingDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import { KpiCard } from '@/Shared/Components/KpiCard';
import { PaginationBar, usePagination } from '@/Shared/Components/PaginationBar';
import { StatusBadge } from '@/Shared/Components/StatusBadge';
import { AppLayout } from '@/Shared/Layouts/AppLayout';

interface AnalysisRow {
    code: string;
    name: string;
    category: string;
    unit: string;
    qty_fisik: number;
    qty_alokasi: number;
    qty_sisa: number;
    kebutuhan_aktif: number;
    selisih: number;
    status_analisis: 'Kurang' | 'Menipis' | 'Cukup';
}

export default function MaterialAnalysisIndex({ rows }: { rows: AnalysisRow[] }) {
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<'ALL' | 'Kurang' | 'Menipis' | 'Cukup'>('ALL');

    const stats = useMemo(
        () => ({
            total: rows.length,
            kurang: rows.filter((r) => r.status_analisis === 'Kurang').length,
            menipis: rows.filter((r) => r.status_analisis === 'Menipis').length,
            cukup: rows.filter((r) => r.status_analisis === 'Cukup').length,
        }),
        [rows]
    );

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return rows.filter((r) => {
            if (filter !== 'ALL' && r.status_analisis !== filter) return false;
            if (!q) return true;
            return (
                r.code.toLowerCase().includes(q) ||
                r.name.toLowerCase().includes(q) ||
                r.category.toLowerCase().includes(q)
            );
        });
    }, [rows, search, filter]);

    const pager = usePagination(filtered, 10);

    return (
        <AppLayout
            title="Analisis Kebutuhan Material"
            subtitle="Perbandingan kebutuhan agregat Work Order aktif terhadap stok gudang tersedia"
            moduleName="Reservation"
            searchPlaceholder="Cari kode material, nama, kategori..."
            searchValue={search}
            onSearchChange={setSearch}
        >
            <div className="flex flex-col gap-6">
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <KpiCard label="Total SKU Material" value={stats.total} icon={Package} tone="sky" />
                    <KpiCard label="Defisit / Kurang" value={stats.kurang} icon={AlertTriangle} tone="rose" />
                    <KpiCard label="Stok Menipis" value={stats.menipis} icon={TrendingDown} tone="amber" />
                    <KpiCard label="Stok Cukup" value={stats.cukup} icon={CheckCircle2} tone="emerald" />
                </section>

                <section className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center gap-1.5 bg-surface p-1 rounded-xl border border-outline-variant w-fit">
                        {(['ALL', 'Kurang', 'Menipis', 'Cukup'] as const).map((f) => (
                            <button
                                key={f}
                                type="button"
                                onClick={() => setFilter(f)}
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                                    filter === f ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
                                }`}
                            >
                                {f === 'ALL' ? 'Semua' : f}
                            </button>
                        ))}
                    </div>

                    <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-surface-low border-b border-outline-variant text-on-surface-variant">
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Kode Material</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Kategori</th>
                                    <th className="py-2.5 px-3 font-semibold">Nama Material</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Satuan</th>
                                    <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">Stok Sisa</th>
                                    <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">Kebutuhan WO</th>
                                    <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">Selisih</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant">
                                {pager.paginatedItems.map((r) => (
                                    <tr key={r.code} className="hover:bg-surface-low/60">
                                        <td className="py-2.5 px-3 font-mono font-semibold text-primary whitespace-nowrap">{r.code}</td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            <StatusBadge label={r.category} />
                                        </td>
                                        <td className="py-2.5 px-3 font-medium text-on-surface">{r.name}</td>
                                        <td className="py-2.5 px-3 font-mono text-on-surface-variant whitespace-nowrap">{r.unit}</td>
                                        <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">{r.qty_sisa}</td>
                                        <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">{r.kebutuhan_aktif}</td>
                                        <td
                                            className={`py-2.5 px-3 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                                                r.selisih < 0 ? 'text-rose-700' : 'text-emerald-700'
                                            }`}
                                        >
                                            {r.selisih >= 0 ? `+${r.selisih}` : r.selisih}
                                        </td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            <StatusBadge label={r.status_analisis} dot />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <PaginationBar
                        page={pager.page}
                        pageSize={pager.pageSize}
                        totalItems={pager.totalItems}
                        totalPages={pager.totalPages}
                        startIndex={pager.startIndex}
                        endIndex={pager.endIndex}
                        onPageChange={pager.setPage}
                        onPageSizeChange={pager.setPageSize}
                    />
                </section>
            </div>
        </AppLayout>
    );
}

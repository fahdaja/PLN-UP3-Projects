import { router, usePage } from '@inertiajs/react';
import { AlertTriangle, CheckCircle2, Package, Pencil, Save, TrendingDown, Warehouse, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { KpiCard } from '@/Shared/Components/KpiCard';
import { PaginationBar, usePagination } from '@/Shared/Components/PaginationBar';
import { StatusBadge } from '@/Shared/Components/StatusBadge';
import { AppLayout } from '@/Shared/Layouts/AppLayout';
import type { SharedPageProps } from '@/types';

interface StockRow {
    code: string;
    name: string;
    category: string;
    unit: string;
    qty_fisik: number;
    qty_alokasi: number;
    qty_sisa: number;
    qty_sap: number;
    qty_mrwi: number;
    status: string;
}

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

export default function WarehouseStocks({
    stocks,
    analysisRows = [],
}: {
    stocks: StockRow[];
    analysisRows?: AnalysisRow[];
}) {
    const { props } = usePage<SharedPageProps>();
    const canManageWarehouse = Boolean(props.auth.actions?.['warehouse.manage']);

    const [activeTab, setActiveTab] = useState<'stocks' | 'analysis'>('stocks');
    const [search, setSearch] = useState('');
    const [stockStatusFilter, setStockStatusFilter] = useState<'ALL' | 'Aman' | 'Menipis' | 'Kritis'>('ALL');
    const [analysisFilter, setAnalysisFilter] = useState<'ALL' | 'Kurang' | 'Menipis' | 'Cukup'>('ALL');

    // Modal Penyesuaian Stok
    const [adjustTarget, setAdjustTarget] = useState<StockRow | null>(null);
    const [adjustFisik, setAdjustFisik] = useState('');

    const stockStats = useMemo(
        () => ({
            total: stocks.length,
            aman: stocks.filter((s) => s.status === 'Aman').length,
            menipis: stocks.filter((s) => s.status === 'Menipis').length,
            kritis: stocks.filter((s) => s.status === 'Kritis').length,
        }),
        [stocks]
    );

    const analysisStats = useMemo(
        () => ({
            total: analysisRows.length,
            kurang: analysisRows.filter((r) => r.status_analisis === 'Kurang').length,
            menipis: analysisRows.filter((r) => r.status_analisis === 'Menipis').length,
            cukup: analysisRows.filter((r) => r.status_analisis === 'Cukup').length,
        }),
        [analysisRows]
    );

    const filteredStocks = useMemo(() => {
        const q = search.trim().toLowerCase();
        return stocks.filter((s) => {
            if (stockStatusFilter !== 'ALL' && s.status !== stockStatusFilter) return false;
            if (!q) return true;
            return (
                s.code.toLowerCase().includes(q) ||
                s.name.toLowerCase().includes(q) ||
                s.category.toLowerCase().includes(q)
            );
        });
    }, [stocks, search, stockStatusFilter]);

    const filteredAnalysis = useMemo(() => {
        const q = search.trim().toLowerCase();
        return analysisRows.filter((r) => {
            if (analysisFilter !== 'ALL' && r.status_analisis !== analysisFilter) return false;
            if (!q) return true;
            return (
                r.code.toLowerCase().includes(q) ||
                r.name.toLowerCase().includes(q) ||
                r.category.toLowerCase().includes(q)
            );
        });
    }, [analysisRows, search, analysisFilter]);

    const stockPager = usePagination(filteredStocks, 10);
    const analysisPager = usePagination(filteredAnalysis, 10);

    const openAdjustModal = (st: StockRow) => {
        setAdjustTarget(st);
        setAdjustFisik(String(st.qty_fisik));
    };

    const submitAdjust = () => {
        if (!adjustTarget) return;
        const qty = Number(adjustFisik);
        if (Number.isNaN(qty) || qty < 0) return;

        router.post(
            `/stok-gudang/${encodeURIComponent(adjustTarget.code)}/adjust`,
            { qty_fisik: qty },
            {
                preserveScroll: true,
                onSuccess: () => setAdjustTarget(null),
            }
        );
    };

    return (
        <AppLayout
            title="Stok Gudang & Analisis Kebutuhan"
            subtitle="Pantau ketersediaan stok fisik, alokasi reservasi, dan perbandingan kebutuhan Work Order aktif"
            moduleName="Warehouse"
            searchPlaceholder="Cari kode, nama material, kategori..."
            searchValue={search}
            onSearchChange={setSearch}
        >
            <div className="flex flex-col gap-6">
                {/* 4 KPI Strip (Adapts to Active Tab) */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {activeTab === 'stocks' ? (
                        <>
                            <KpiCard label="Total SKU Material" value={stockStats.total} icon={Warehouse} tone="sky" />
                            <KpiCard label="Stok Aman" value={stockStats.aman} icon={CheckCircle2} tone="emerald" />
                            <KpiCard label="Stok Menipis" value={stockStats.menipis} icon={TrendingDown} tone="amber" />
                            <KpiCard label="Stok Kritis" value={stockStats.kritis} icon={AlertTriangle} tone="rose" />
                        </>
                    ) : (
                        <>
                            <KpiCard label="Total SKU Dianalisis" value={analysisStats.total} icon={Package} tone="sky" />
                            <KpiCard label="Defisit / Kurang" value={analysisStats.kurang} icon={AlertTriangle} tone="rose" />
                            <KpiCard label="Stok Menipis" value={analysisStats.menipis} icon={TrendingDown} tone="amber" />
                            <KpiCard label="Stok Cukup" value={analysisStats.cukup} icon={CheckCircle2} tone="emerald" />
                        </>
                    )}
                </section>

                {/* Tab Switcher + Table */}
                <section className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-1.5 bg-surface p-1 rounded-xl border border-outline-variant w-fit">
                            <button
                                type="button"
                                onClick={() => setActiveTab('stocks')}
                                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                    activeTab === 'stocks' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
                                }`}
                            >
                                <Warehouse className="w-3.5 h-3.5" />
                                Stok Gudang
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('analysis')}
                                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                    activeTab === 'analysis' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
                                }`}
                            >
                                <Package className="w-3.5 h-3.5" />
                                Analisis Kebutuhan
                            </button>
                        </div>

                        {activeTab === 'stocks' ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                                {(['ALL', 'Aman', 'Menipis', 'Kritis'] as const).map((f) => (
                                    <button
                                        key={f}
                                        type="button"
                                        onClick={() => setStockStatusFilter(f)}
                                        className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                                            stockStatusFilter === f
                                                ? 'bg-primary-container border-primary text-primary'
                                                : 'border-outline-variant text-on-surface-variant hover:bg-surface-low'
                                        }`}
                                    >
                                        {f === 'ALL' ? 'Semua' : f}
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-wrap items-center gap-1.5">
                                {(['ALL', 'Kurang', 'Menipis', 'Cukup'] as const).map((f) => (
                                    <button
                                        key={f}
                                        type="button"
                                        onClick={() => setAnalysisFilter(f)}
                                        className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                                            analysisFilter === f
                                                ? 'bg-primary-container border-primary text-primary'
                                                : 'border-outline-variant text-on-surface-variant hover:bg-surface-low'
                                        }`}
                                    >
                                        {f === 'ALL' ? 'Semua' : f}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {activeTab === 'stocks' ? (
                        <>
                            <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-surface-low border-b border-outline-variant text-on-surface-variant uppercase tracking-wider text-[11px]">
                                            <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Kode Material</th>
                                            <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Kategori</th>
                                            <th className="py-2.5 px-3 font-semibold">Nama Material</th>
                                            <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Satuan</th>
                                            <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">Stok Fisik</th>
                                            <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">Alokasi</th>
                                            <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">Sisa Tersedia</th>
                                            <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Status</th>
                                            {canManageWarehouse && (
                                                <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">Aksi</th>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-outline-variant">
                                        {stockPager.paginatedItems.map((st) => (
                                            <tr key={st.code} className="hover:bg-surface-low/60">
                                                <td className="py-2.5 px-3 font-mono font-semibold text-primary whitespace-nowrap">{st.code}</td>
                                                <td className="py-2.5 px-3 whitespace-nowrap">
                                                    <StatusBadge label={st.category} />
                                                </td>
                                                <td className="py-2.5 px-3 font-medium text-on-surface">{st.name}</td>
                                                <td className="py-2.5 px-3 font-mono text-on-surface-variant whitespace-nowrap">{st.unit}</td>
                                                <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap">{st.qty_fisik}</td>
                                                <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">{st.qty_alokasi}</td>
                                                <td className="py-2.5 px-3 text-right font-mono font-bold text-primary tabular-nums whitespace-nowrap">{st.qty_sisa}</td>
                                                <td className="py-2.5 px-3 whitespace-nowrap">
                                                    <StatusBadge label={st.status} dot />
                                                </td>
                                                {canManageWarehouse && (
                                                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                                        <button
                                                            type="button"
                                                            onClick={() => openAdjustModal(st)}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-low border border-outline-variant hover:bg-primary-container text-primary font-semibold"
                                                        >
                                                            <Pencil className="w-3.5 h-3.5" />
                                                            Sesuaikan
                                                        </button>
                                                    </td>
                                                )}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <PaginationBar
                                page={stockPager.page}
                                pageSize={stockPager.pageSize}
                                totalItems={stockPager.totalItems}
                                totalPages={stockPager.totalPages}
                                startIndex={stockPager.startIndex}
                                endIndex={stockPager.endIndex}
                                onPageChange={stockPager.setPage}
                                onPageSizeChange={stockPager.setPageSize}
                            />
                        </>
                    ) : (
                        <>
                            <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-surface-low border-b border-outline-variant text-on-surface-variant uppercase tracking-wider text-[11px]">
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
                                        {analysisPager.paginatedItems.map((r) => (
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
                                page={analysisPager.page}
                                pageSize={analysisPager.pageSize}
                                totalItems={analysisPager.totalItems}
                                totalPages={analysisPager.totalPages}
                                startIndex={analysisPager.startIndex}
                                endIndex={analysisPager.endIndex}
                                onPageChange={analysisPager.setPage}
                                onPageSizeChange={analysisPager.setPageSize}
                            />
                        </>
                    )}
                </section>
            </div>

            {/* Modal Penyesuaian Stok Fisik */}
            {adjustTarget && (
                <div className="fixed inset-0 z-40 bg-on-surface/50 flex items-center justify-center p-4">
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-md shadow-xl overflow-hidden"
                    >
                        <header className="bg-primary text-on-primary px-5 py-4 flex items-center justify-between">
                            <div>
                                <p className="font-mono text-[11px] text-on-primary/80">{adjustTarget.code}</p>
                                <h2 className="font-headline text-base font-bold">Penyesuaian Stok Fisik</h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setAdjustTarget(null)}
                                className="p-1 text-on-primary/80 hover:text-on-primary"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </header>
                        <div className="p-5 flex flex-col gap-4">
                            <div className="p-3 rounded-lg bg-surface border border-outline-variant text-xs">
                                <p className="font-semibold text-on-surface">{adjustTarget.name}</p>
                                <p className="text-on-surface-variant mt-1">
                                    Alokasi aktif: <strong className="font-mono text-on-surface">{adjustTarget.qty_alokasi} {adjustTarget.unit}</strong> · Sisa saat ini:{' '}
                                    <strong className="font-mono text-primary">{adjustTarget.qty_sisa} {adjustTarget.unit}</strong>
                                </p>
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                                    Jumlah Stok Fisik Baru ({adjustTarget.unit}) *
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    value={adjustFisik}
                                    onChange={(e) => setAdjustFisik(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant font-mono text-sm focus:border-primary focus:outline-none"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-1 border-t border-outline-variant">
                                <button
                                    type="button"
                                    onClick={() => setAdjustTarget(null)}
                                    className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold text-on-surface-variant"
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    onClick={submitAdjust}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                                >
                                    <Save className="w-3.5 h-3.5" />
                                    Simpan Stok
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}

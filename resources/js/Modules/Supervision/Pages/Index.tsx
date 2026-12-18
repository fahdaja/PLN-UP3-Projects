import { router, usePage } from '@inertiajs/react';
import { CheckCircle2, ClipboardCheck, FileCheck2, HardHat, Lock, Search, Unlock, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { KpiCard } from '@/Shared/Components/KpiCard';
import { PaginationBar, usePagination } from '@/Shared/Components/PaginationBar';
import { StatusBadge } from '@/Shared/Components/StatusBadge';
import { AppLayout } from '@/Shared/Layouts/AppLayout';
import type { SharedPageProps } from '@/types';

interface SpvWo {
    id: string;
    no_work_order: string;
    customer_name: string;
    vendor: string;
    status: string;
    progress: number;
    progress_jasa_locked: boolean | null;
    retur_status: string | null;
    slip_retur_number: string | null;
    pickups: { id: string; surat_jalan_number: string; date: string; status: string | null; notes?: string | null }[];
}

type SpvFilter = 'ALL' | 'MENUNGGU_SJ' | 'CLOSEOUT' | 'RETUR';

export default function SupervisionIndex({ workOrders }: { workOrders: SpvWo[] }) {
    const { props } = usePage<SharedPageProps>();
    const canVerify = Boolean(props.auth.actions?.['supervision.verify']);

    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<SpvFilter>('ALL');
    const [activeWoId, setActiveWoId] = useState<string | null>(null);
    const [sjNotes, setSjNotes] = useState<Record<string, string>>({});
    const [returNotes, setReturNotes] = useState<Record<string, string>>({});

    const kpi = useMemo(() => {
        const menungguSj = workOrders.filter((w) => w.pickups.some((p) => !p.status || p.status === 'MENUNGGU_VERIFIKASI')).length;
        const closeoutLocked = workOrders.filter((w) => Boolean(w.progress_jasa_locked)).length;
        const menungguRetur = workOrders.filter((w) => w.retur_status === 'MENUNGGU_PENGAWAS').length;
        return { total: workOrders.length, menungguSj, closeoutLocked, menungguRetur };
    }, [workOrders]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return workOrders.filter((wo) => {
            if (filter === 'MENUNGGU_SJ' && !wo.pickups.some((p) => !p.status || p.status === 'MENUNGGU_VERIFIKASI')) return false;
            if (filter === 'CLOSEOUT' && !wo.progress_jasa_locked) return false;
            if (filter === 'RETUR' && wo.retur_status !== 'MENUNGGU_PENGAWAS') return false;
            if (!q) return true;
            return (
                wo.no_work_order.toLowerCase().includes(q) ||
                wo.customer_name.toLowerCase().includes(q) ||
                wo.vendor.toLowerCase().includes(q)
            );
        });
    }, [workOrders, filter, search]);

    const pager = usePagination(filtered, 10);
    const activeWo = useMemo(
        () => (activeWoId ? workOrders.find((w) => w.id === activeWoId) ?? null : null),
        [workOrders, activeWoId]
    );

    const getNextActionLabel = (wo: SpvWo): string => {
        if (!canVerify) return 'Detail';
        if (wo.retur_status === 'MENUNGGU_PENGAWAS') return 'Sahkan TUG-10';
        if (wo.pickups.some((p) => !p.status || p.status === 'MENUNGGU_VERIFIKASI')) return 'Verifikasi SJ';
        if (!wo.progress_jasa_locked && wo.progress >= 100) return 'Kunci Closeout';
        return 'Kelola Verifikasi';
    };

    return (
        <AppLayout
            title="Verifikasi Lapangan & Closeout"
            subtitle="Periksa fisik Surat Jalan TUG-9, kunci Closeout Jasa, dan sahkan pengajuan retur TUG-10"
            moduleName="Supervision"
        >
            <div className="flex flex-col gap-6">
                {/* KPI Strip */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <KpiCard label="Total WO Diawasi" value={kpi.total} icon={HardHat} tone="sky" />
                    <KpiCard label="Menunggu Verif SJ" value={kpi.menungguSj} icon={ClipboardCheck} tone="amber" />
                    <KpiCard label="Closeout Terkunci" value={kpi.closeoutLocked} icon={Lock} tone="indigo" />
                    <KpiCard label="TUG-10 Menunggu Sahkan" value={kpi.menungguRetur} icon={FileCheck2} tone="violet" />
                </section>

                {/* Clean Paginated Table */}
                <section className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5 bg-surface border border-outline-variant p-1 rounded-xl">
                            {(
                                [
                                    { id: 'ALL', label: 'Semua' },
                                    { id: 'MENUNGGU_SJ', label: 'Menunggu SJ' },
                                    { id: 'CLOSEOUT', label: 'Closeout Terkunci' },
                                    { id: 'RETUR', label: 'Verifikasi TUG-10' },
                                ] as const
                            ).map((t) => (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => setFilter(t.id)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                        filter === t.id ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
                                    }`}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>
                        <div className="relative w-full sm:w-72">
                            <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari No. WO, pelanggan, vendor..."
                                className="w-full pl-9 pr-3 py-2 rounded-lg border border-outline-variant bg-surface text-xs focus:border-primary focus:outline-none"
                            />
                        </div>
                    </div>

                    <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-surface-low border-b border-outline-variant text-on-surface-variant uppercase tracking-wider text-[11px]">
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">No. WO</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Pelanggan</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Vendor</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Progres Jasa</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">SJ TUG-9</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Closeout</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Retur TUG-10</th>
                                    <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant">
                                {pager.paginatedItems.map((wo) => {
                                    const pendingSjCount = wo.pickups.filter((p) => !p.status || p.status === 'MENUNGGU_VERIFIKASI').length;
                                    return (
                                        <tr key={wo.id} className="hover:bg-surface-low/60">
                                            <td className="py-3 px-3 font-mono font-semibold text-primary whitespace-nowrap">
                                                {wo.no_work_order}
                                            </td>
                                            <td className="py-3 px-3 font-semibold text-on-surface whitespace-nowrap">
                                                {wo.customer_name}
                                            </td>
                                            <td className="py-3 px-3 text-on-surface-variant whitespace-nowrap">
                                                {wo.vendor}
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                <div className="flex items-center gap-2 min-w-[96px]">
                                                    <div className="flex-1 h-2 bg-surface-low rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full bg-emerald-500 rounded-full"
                                                            style={{ width: `${Math.min(100, wo.progress)}%` }}
                                                        />
                                                    </div>
                                                    <span className="font-mono font-semibold tabular-nums w-9 text-right">
                                                        {wo.progress}%
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                {wo.pickups.length === 0 ? (
                                                    <span className="text-outline">Belum ada</span>
                                                ) : pendingSjCount > 0 ? (
                                                    <StatusBadge label={`${pendingSjCount} Menunggu`} tone="amber" dot />
                                                ) : (
                                                    <StatusBadge label={`${wo.pickups.length} Selesai`} tone="emerald" />
                                                )}
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                <StatusBadge
                                                    label={wo.progress_jasa_locked ? 'Terkunci' : 'Terbuka'}
                                                    tone={wo.progress_jasa_locked ? 'indigo' : 'slate'}
                                                />
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                {wo.retur_status ? (
                                                    <StatusBadge label={wo.retur_status} dot />
                                                ) : (
                                                    <span className="text-outline">-</span>
                                                )}
                                            </td>
                                            <td className="py-3 px-3 text-right whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => setActiveWoId(wo.id)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary font-semibold hover:bg-primary-hover"
                                                >
                                                    {getNextActionLabel(wo)}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {filtered.length === 0 && (
                                    <tr>
                                        <td colSpan={8} className="py-10 text-center text-on-surface-variant">
                                            Tidak ada Work Order yang cocok dengan filter saat ini.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <PaginationBar
                        page={pager.page}
                        pageSize={pager.pageSize}
                        totalPages={pager.totalPages}
                        totalItems={pager.totalItems}
                        startIndex={pager.startIndex}
                        endIndex={pager.endIndex}
                        onPageChange={pager.setPage}
                        onPageSizeChange={pager.setPageSize}
                    />
                </section>
            </div>

            {/* Verification Modal */}
            {activeWo && (
                <div className="fixed inset-0 z-50 bg-on-surface/50 overflow-y-auto p-3 sm:p-5 flex items-start justify-center">
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-3xl my-4 shadow-xl overflow-hidden"
                    >
                        <div className="bg-primary text-on-primary px-6 py-4 flex items-start justify-between gap-4">
                            <div>
                                <span className="font-mono text-xs text-on-primary/80">{activeWo.no_work_order}</span>
                                <h2 className="font-headline text-lg font-bold leading-snug">{activeWo.customer_name}</h2>
                                <p className="text-xs text-on-primary/80 mt-0.5">
                                    {activeWo.vendor} • Progres Jasa: {activeWo.progress}%
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActiveWoId(null)}
                                aria-label="Tutup modal verifikasi pengawas"
                                className="p-1.5 rounded-lg text-on-primary/80 hover:text-on-primary hover:bg-on-primary/15"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 flex flex-col gap-5">
                            {/* Mini 3-Step Verification Stepper */}
                            <div className="grid grid-cols-3 gap-2">
                                {(
                                    [
                                        {
                                            num: 1,
                                            title: 'Verifikasi SJ TUG-9',
                                            done:
                                                activeWo.pickups.length > 0 &&
                                                activeWo.pickups.every((p) => p.status && p.status !== 'MENUNGGU_VERIFIKASI'),
                                            sub:
                                                activeWo.pickups.length === 0
                                                    ? 'Belum ada SJ'
                                                    : `${activeWo.pickups.filter((p) => p.status && p.status !== 'MENUNGGU_VERIFIKASI').length}/${activeWo.pickups.length} SJ diverifikasi`,
                                        },
                                        {
                                            num: 2,
                                            title: 'Closeout Jasa',
                                            done: Boolean(activeWo.progress_jasa_locked),
                                            sub: activeWo.progress_jasa_locked ? 'Terkunci' : `Progres ${activeWo.progress}%`,
                                        },
                                        {
                                            num: 3,
                                            title: 'Pengesahan TUG-10',
                                            done:
                                                activeWo.retur_status === 'MENUNGGU_GUDANG' ||
                                                activeWo.retur_status === 'DISETUJUI_GUDANG',
                                            sub: activeWo.retur_status ?? 'Belum ada retur',
                                        },
                                    ] as const
                                ).map((step) => (
                                    <div
                                        key={step.num}
                                        className={`p-2.5 rounded-xl border flex items-center gap-2.5 text-xs ${
                                            step.done
                                                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                                                : 'bg-surface border-outline-variant text-on-surface-variant'
                                        }`}
                                    >
                                        <span
                                            className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                                                step.done ? 'bg-emerald-600 text-white' : 'bg-surface-low border border-outline-variant text-on-surface'
                                            }`}
                                        >
                                            {step.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : step.num}
                                        </span>
                                        <div className="min-w-0">
                                            <p className="font-bold leading-tight truncate">{step.title}</p>
                                            <p className="text-[10px] opacity-80 truncate">{step.sub}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Closeout Jasa Action */}
                            {canVerify && (
                                <div className="p-4 rounded-xl bg-surface border border-outline-variant flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <p className="text-xs font-bold text-on-surface">Penguncian Closeout Jasa</p>
                                        <p className="text-[11px] text-on-surface-variant mt-0.5">
                                            Status saat ini:{' '}
                                            <strong>{activeWo.progress_jasa_locked ? 'Terkunci (Siap Sweeping)' : 'Terbuka (Vendor masih bisa update)'}</strong>
                                        </p>
                                    </div>
                                    {activeWo.progress_jasa_locked ? (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                router.post(`/verifikasi-pengawas/${activeWo.id}/closeout`, { lock: false }, { preserveScroll: true })
                                            }
                                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-lowest border border-outline-variant text-xs font-semibold hover:bg-surface-low"
                                        >
                                            <Unlock className="w-3.5 h-3.5 text-primary" />
                                            Buka Kunci Closeout
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                router.post(`/verifikasi-pengawas/${activeWo.id}/closeout`, { lock: true }, { preserveScroll: true })
                                            }
                                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                                        >
                                            <Lock className="w-3.5 h-3.5" />
                                            Kunci Closeout Jasa
                                        </button>
                                    )}
                                </div>
                            )}

                            {/* Pengesahan Retur TUG-10 */}
                            {canVerify && activeWo.retur_status === 'MENUNGGU_PENGAWAS' && (
                                <div className="p-4 rounded-xl bg-primary-container/50 border border-primary/20 flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex-1 min-w-[220px]">
                                        <p className="text-xs font-semibold text-primary">
                                            Pengajuan Retur TUG-10 ({activeWo.slip_retur_number ?? '-'}) Menunggu Pengesahan
                                        </p>
                                        <input
                                            type="text"
                                            value={returNotes[activeWo.id] ?? ''}
                                            onChange={(e) => setReturNotes((p) => ({ ...p, [activeWo.id]: e.target.value }))}
                                            placeholder="Catatan verifikasi lapangan untuk Gudang (opsional)..."
                                            className="mt-2 w-full px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-lowest text-xs"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            router.post(
                                                `/verifikasi-pengawas/${activeWo.id}/approve-return`,
                                                { notes: returNotes[activeWo.id] || null },
                                                { preserveScroll: true }
                                            )
                                        }
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                                    >
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        Sahkan TUG-10 ke Gudang
                                    </button>
                                </div>
                            )}

                            {/* Verifikasi Fisik Surat Jalan (TUG-9) */}
                            <div className="flex flex-col gap-2">
                                <h3 className="text-xs font-bold uppercase tracking-wider text-outline">
                                    Verifikasi Fisik Surat Jalan (TUG-9)
                                </h3>
                                {activeWo.pickups.length > 0 ? (
                                    <div className="divide-y divide-outline-variant border border-outline-variant rounded-lg">
                                        {activeWo.pickups.map((p) => (
                                            <div key={p.id} className="p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="font-mono font-semibold text-primary">{p.surat_jalan_number}</span>
                                                    <span className="font-mono text-on-surface-variant">{p.date}</span>
                                                    <StatusBadge label={p.status ?? 'MENUNGGU_VERIFIKASI'} dot />
                                                </div>
                                                {canVerify && (
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <input
                                                            type="text"
                                                            value={sjNotes[p.id] ?? p.notes ?? ''}
                                                            onChange={(e) => setSjNotes((prev) => ({ ...prev, [p.id]: e.target.value }))}
                                                            placeholder="Catatan fisik SJ..."
                                                            className="w-48 px-2.5 py-1 rounded-lg border border-outline-variant text-xs"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                router.post(
                                                                    `/verifikasi-pengawas/sj/${p.id}/verify`,
                                                                    { status: 'SESUAI', notes: sjNotes[p.id] || null },
                                                                    { preserveScroll: true }
                                                                )
                                                            }
                                                            className="px-3 py-1 rounded-lg bg-primary text-on-primary font-semibold hover:bg-primary-hover"
                                                        >
                                                            SESUAI
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                router.post(
                                                                    `/verifikasi-pengawas/sj/${p.id}/verify`,
                                                                    { status: 'ADA_SELISIH', notes: sjNotes[p.id] || null },
                                                                    { preserveScroll: true }
                                                                )
                                                            }
                                                            className="px-3 py-1 rounded-lg bg-status-alert-bg text-status-alert-text font-semibold"
                                                        >
                                                            ADA SELISIH
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-xs text-on-surface-variant">Belum ada Surat Jalan TUG-9 dari vendor.</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}

import { Link, router, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    Check,
    CheckCircle2,
    ChevronRight,
    ClipboardCheck,
    FileCheck2,
    HardHat,
    Trash2,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { KpiCard } from '@/Shared/Components/KpiCard';
import { PaginationBar, usePagination } from '@/Shared/Components/PaginationBar';
import { StatusBadge } from '@/Shared/Components/StatusBadge';
import { AppLayout } from '@/Shared/Layouts/AppLayout';
import type { SharedPageProps } from '@/types';

interface DaftungWo {
    id: string;
    no_work_order: string;
    category: string;
    vendor: string;
    spk_number: string | null;
    supervisor: string;
    supervisor1: string | null;
    supervisor2: string | null;
    progress: number;
    progress_material: number | null;
    progress_jasa: number | null;
    status: string;
    approval_status: string | null;
    reservation_status: string;
    reservation_number: string | null;
    is_hold: boolean | null;
    hold_reason: string | null;
    surat_jalan_number: string | null;
    sj_verification_status: string | null;
    progress_jasa_locked: boolean | null;
    retur_status: string | null;
    vendor_realization_submitted: boolean | null;
    pengawas_realization_verified: boolean | null;
}

interface DaftungRow {
    id: string;
    idpel: string;
    survey_id: string | null;
    customer_name: string;
    source: string;
    wo_issued: string;
    nidi: boolean;
    slo: boolean;
    status: string;
    daya: string | null;
    tarif: string | null;
    ulp: string | null;
    location: string | null;
    woCount: number;
    workOrders: DaftungWo[];
}

interface WoStageInfo {
    label: string;
    hint: string;
    nextLabel: string;
    nextHref: string;
    isDone: boolean;
    isWarning: boolean;
}

function getWoOperationalStage(w: DaftungWo): WoStageInfo {
    if (w.approval_status === 'PENDING') {
        return {
            label: 'Menunggu Asman',
            hint: 'WO menunggu tanda tangan digital Asman Konstruksi',
            nextLabel: 'Buka Persetujuan WO',
            nextHref: '/persetujuan-wo',
            isDone: false,
            isWarning: false,
        };
    }
    if (w.approval_status === 'REJECTED') {
        return {
            label: 'Dikembalikan Asman',
            hint: 'WO perlu revisi volume atau penyesuaian RAB',
            nextLabel: 'Buka Work Order',
            nextHref: '/wo',
            isDone: false,
            isWarning: true,
        };
    }
    if (w.is_hold || w.reservation_status === 'Hold') {
        return {
            label: 'Ditahan (HOLD)',
            hint: w.hold_reason || 'Reservasi material ditahan pengawas',
            nextLabel: 'Cek Reservasi Material',
            nextHref: '/reservasi-material',
            isDone: false,
            isWarning: true,
        };
    }
    if (w.retur_status === 'RETUR_DITOLAK') {
        return {
            label: 'Revisi Retur TUG-10',
            hint: 'Retur ditolak Gudang — perlu revisi vendor',
            nextLabel: 'Buka Menu Vendor',
            nextHref: '/vendor-ambil',
            isDone: false,
            isWarning: true,
        };
    }
    if (w.retur_status === 'MENUNGGU_GUDANG') {
        return {
            label: 'Verifikasi Retur Gudang',
            hint: 'Menunggu persetujuan fisik TUG-10 Admin Gudang',
            nextLabel: 'Buka Mutasi Gudang',
            nextHref: '/mutasi-material',
            isDone: false,
            isWarning: false,
        };
    }
    if (w.retur_status === 'MENUNGGU_PENGAWAS') {
        return {
            label: 'Verif TUG-10 Pengawas',
            hint: 'Menunggu pengesahan laporan TUG-10 Pengawas',
            nextLabel: 'Buka Verifikasi Pengawas',
            nextHref: '/verifikasi-pengawas',
            isDone: false,
            isWarning: false,
        };
    }
    if (w.status === 'Selesai') {
        return {
            label: 'Selesai (Final Lock)',
            hint: 'Sweeping disetujui Gudang — siap penyalaan',
            nextLabel: 'Lihat Sweeping Material',
            nextHref: '/sweeping-material',
            isDone: true,
            isWarning: false,
        };
    }
    if (w.status === 'Closeout' || w.progress_jasa_locked) {
        return {
            label: 'Closeout • Siap TUG-10 / Sweeping',
            hint: 'Progres jasa dikunci — lanjutkan TUG-10 & Sweeping',
            nextLabel: 'Buka Sweeping Material',
            nextHref: '/sweeping-material',
            isDone: w.retur_status === 'DISETUJUI_GUDANG',
            isWarning: false,
        };
    }
    if (w.sj_verification_status === 'ADA_SELISIH') {
        return {
            label: 'SJ Ada Selisih',
            hint: 'Menunggu SJ susulan vendor atau pengecekan ulang',
            nextLabel: 'Buka Pengambilan Vendor',
            nextHref: '/vendor-ambil',
            isDone: false,
            isWarning: true,
        };
    }
    if (!w.reservation_number && w.reservation_status === 'Belum Reservasi') {
        return {
            label: 'Belum Reservasi',
            hint: 'Menunggu reservasi stok gudang SAP/Non-SAP',
            nextLabel: 'Buat Reservasi Material',
            nextHref: '/reservasi-material',
            isDone: false,
            isWarning: false,
        };
    }
    if (!w.surat_jalan_number) {
        return {
            label: 'Siap Ambil Vendor',
            hint: 'Reservasi aktif — menunggu pengambilan TUG-9',
            nextLabel: 'Buka Pengambilan Vendor',
            nextHref: '/vendor-ambil',
            isDone: false,
            isWarning: false,
        };
    }
    return {
        label: 'Konstruksi Lapangan',
        hint: 'Pengerjaan fisik & pelaporan progres berjalan',
        nextLabel: 'Buka Verifikasi Pengawas',
        nextHref: '/verifikasi-pengawas',
        isDone: false,
        isWarning: false,
    };
}

function buildTimeline(w: DaftungWo): { title: string; desc: string; state: 'done' | 'active' | 'warning' | 'pending' }[] {
    const approved = w.approval_status === 'APPROVED';
    const reserved = Boolean(w.reservation_number) || w.reservation_status !== 'Belum Reservasi';
    const pickedUp = Boolean(w.surat_jalan_number);
    const sjVerified = w.sj_verification_status === 'SESUAI';
    const closeout = Boolean(w.progress_jasa_locked) || w.status === 'Closeout' || w.status === 'Selesai';
    const tug10Done = w.retur_status === 'DISETUJUI_GUDANG';
    const sweepingDone = w.status === 'Selesai';

    return [
        {
            title: '1. Persetujuan Asman Konstruksi',
            desc: approved ? 'WO disetujui dengan TTD Digital Asman' : `Status approval: ${w.approval_status ?? 'PENDING'}`,
            state: approved ? 'done' : w.approval_status === 'REJECTED' ? 'warning' : 'active',
        },
        {
            title: '2. Reservasi Material (SAP / Non-SAP)',
            desc: w.is_hold ? `HOLD: ${w.hold_reason ?? 'Ditahan sementara'}` : reserved ? `Reservasi ${w.reservation_number ?? 'Aktif'}` : 'Menunggu reservasi stok gudang',
            state: w.is_hold ? 'warning' : reserved ? 'done' : approved ? 'active' : 'pending',
        },
        {
            title: '3. Pengambilan Material Vendor (TUG-9)',
            desc: pickedUp ? `SJ terakhir: ${w.surat_jalan_number}` : 'Menunggu pengambilan material',
            state: pickedUp ? 'done' : reserved ? 'active' : 'pending',
        },
        {
            title: '4. Verifikasi Fisik Surat Jalan',
            desc: sjVerified ? 'Fisik SJ diverifikasi SESUAI oleh Pengawas' : w.sj_verification_status === 'ADA_SELISIH' ? 'Ada selisih kuota SJ' : 'Menunggu cek fisik Pengawas',
            state: w.sj_verification_status === 'ADA_SELISIH' ? 'warning' : sjVerified ? 'done' : pickedUp ? 'active' : 'pending',
        },
        {
            title: '5. Realisasi Progres Jasa & Closeout',
            desc: closeout ? 'Progres jasa dikunci (Closeout)' : `Progres saat ini ${w.progress ?? 0}%`,
            state: closeout ? 'done' : pickedUp ? 'active' : 'pending',
        },
        {
            title: '6. Realisasi Terpasang & Retur TUG-10',
            desc: tug10Done ? 'Retur TUG-10 disetujui Gudang' : w.retur_status === 'RETUR_DITOLAK' ? 'Retur ditolak Gudang (perlu revisi)' : `Status retur: ${w.retur_status ?? 'Belum ada'}`,
            state: w.retur_status === 'RETUR_DITOLAK' ? 'warning' : tug10Done ? 'done' : closeout ? 'active' : 'pending',
        },
        {
            title: '7. Sweeping Material & Penyalaan',
            desc: sweepingDone ? 'Sweeping disetujui final Gudang (Final Lock)' : 'Menunggu rekonsiliasi Sweeping 4 TTD',
            state: sweepingDone ? 'done' : tug10Done ? 'active' : 'pending',
        },
    ];
}

export default function DaftungIndex({ daftungs }: { daftungs: DaftungRow[] }) {
    const { props } = usePage<SharedPageProps>();
    const permissions = props.auth.permissions ?? {};
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<'ALL' | 'SIAP_WO' | 'KONSTRUKSI' | 'SELESAI'>('ALL');
    const [detailModal, setDetailModal] = useState<{ daftung: DaftungRow; wo: DaftungWo } | null>(null);

    const classifyRow = (d: DaftungRow): 'SIAP_WO' | 'KONSTRUKSI' | 'SELESAI' => {
        if (d.workOrders.length === 0) return 'SIAP_WO';
        const allDone = d.workOrders.every((w) => getWoOperationalStage(w).isDone);
        return allDone ? 'SELESAI' : 'KONSTRUKSI';
    };

    const stats = useMemo(() => {
        let siapWo = 0;
        let konstruksi = 0;
        let selesai = 0;
        daftungs.forEach((d) => {
            const cat = classifyRow(d);
            if (cat === 'SIAP_WO') siapWo++;
            else if (cat === 'SELESAI') selesai++;
            else konstruksi++;
        });
        return { total: daftungs.length, siapWo, konstruksi, selesai };
    }, [daftungs]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return daftungs.filter((d) => {
            if (filter !== 'ALL' && classifyRow(d) !== filter) return false;
            if (!q) return true;
            return (
                d.id.toLowerCase().includes(q) ||
                d.customer_name.toLowerCase().includes(q) ||
                d.idpel.toLowerCase().includes(q) ||
                (d.survey_id ?? '').toLowerCase().includes(q) ||
                (d.ulp ?? '').toLowerCase().includes(q)
            );
        });
    }, [daftungs, search, filter]);

    const pager = usePagination(filtered, 10);

    const toggleFlag = (item: DaftungRow, field: 'nidi' | 'slo') => {
        router.post(
            `/daftung/${item.id}/readiness`,
            {
                nidi: field === 'nidi' ? !item.nidi : item.nidi,
                slo: field === 'slo' ? !item.slo : item.slo,
            },
            { preserveScroll: true }
        );
    };

    return (
        <AppLayout
            title="Daftar Tunggu (Daftung)"
            subtitle="Monitoring pelanggan terverifikasi AP2T, tahap operasional Work Order, NIDI/SLO, dan timeline 7 langkah"
            moduleName="Daftung"
            searchPlaceholder="Cari ID Daftung, IDPEL, pelanggan, ULP..."
            searchValue={search}
            onSearchChange={setSearch}
            headerActions={
                permissions['wo'] ? (
                    <Link
                        href="/wo"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover"
                    >
                        <span>Terbitkan Work Order</span>
                        <ArrowRight className="w-4 h-4" />
                    </Link>
                ) : null
            }
        >
            <div className="flex flex-col gap-6">
                {/* 4 KPI Summary Cards */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <KpiCard label="Total Daftar Tunggu" value={stats.total} icon={FileCheck2} tone="sky" />
                    <KpiCard label="Siap Terbit WO" value={stats.siapWo} icon={ClipboardCheck} tone="violet" />
                    <KpiCard label="Dalam Konstruksi" value={stats.konstruksi} icon={HardHat} tone="cyan" />
                    <KpiCard label="Selesai / Closeout" value={stats.selesai} icon={CheckCircle2} tone="emerald" />
                </section>

                {/* Filter Tabs + Table */}
                <section className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center gap-1.5 bg-surface p-1 rounded-xl border border-outline-variant w-fit">
                        {(
                            [
                                { id: 'ALL', label: `Semua (${stats.total})` },
                                { id: 'SIAP_WO', label: `Siap Terbit WO (${stats.siapWo})` },
                                { id: 'KONSTRUKSI', label: `Konstruksi (${stats.konstruksi})` },
                                { id: 'SELESAI', label: `Selesai (${stats.selesai})` },
                            ] as const
                        ).map((t) => (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => setFilter(t.id)}
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                    filter === t.id ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
                                }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-surface-low border-b border-outline-variant text-on-surface-variant">
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">ID Daftung</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">IDPEL</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Pelanggan</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">ULP</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Daya</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Tarif</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">NIDI</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">SLO</th>
                                    <th className="py-2.5 px-3 font-semibold min-w-64">Monitoring Work Order (Timeline)</th>
                                    <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant">
                                {pager.paginatedItems.map((d) => (
                                    <tr key={d.id} className="hover:bg-surface-low/60">
                                        <td className="py-2.5 px-3 font-mono font-semibold text-primary whitespace-nowrap">{d.id}</td>
                                        <td className="py-2.5 px-3 font-mono text-on-surface-variant whitespace-nowrap">{d.idpel || '-'}</td>
                                        <td className="py-2.5 px-3 font-semibold text-on-surface whitespace-nowrap">{d.customer_name}</td>
                                        <td className="py-2.5 px-3 text-on-surface-variant whitespace-nowrap">{d.ulp ?? '-'}</td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            <StatusBadge label={d.daya ?? '-'} tone="cyan" />
                                        </td>
                                        <td className="py-2.5 px-3 font-mono font-semibold text-on-surface whitespace-nowrap">{d.tarif ?? '-'}</td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() => toggleFlag(d, 'nidi')}
                                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition-colors ${
                                                    d.nidi
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                        : 'bg-amber-50 text-amber-800 border-amber-200'
                                                }`}
                                            >
                                                {d.nidi ? 'Ada' : 'Belum'}
                                            </button>
                                        </td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() => toggleFlag(d, 'slo')}
                                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition-colors ${
                                                    d.slo
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                        : 'bg-amber-50 text-amber-800 border-amber-200'
                                                }`}
                                            >
                                                {d.slo ? 'Ada' : 'Belum'}
                                            </button>
                                        </td>
                                        <td className="py-2.5 px-3">
                                            <div className="flex items-center gap-1 mb-1.5">
                                                {(
                                                    [
                                                        { key: 'Paket 1', short: 'P1' },
                                                        { key: 'Paket 2', short: 'P2' },
                                                        { key: 'Tiang', short: 'TB' },
                                                    ] as const
                                                ).map((pkg) => {
                                                    const issued = d.workOrders.some((w) => w.category === pkg.key);
                                                    return (
                                                        <span
                                                            key={pkg.key}
                                                            title={issued ? `${pkg.key}: WO Terbit` : `${pkg.key}: Belum WO`}
                                                            className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold border ${
                                                                issued
                                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                    : 'bg-surface-low text-outline border-outline-variant'
                                                            }`}
                                                        >
                                                            {pkg.short}
                                                        </span>
                                                    );
                                                })}
                                            </div>
                                            {d.workOrders.length > 0 ? (
                                                <div className="flex flex-col gap-1.5">
                                                    {d.workOrders.map((wo) => {
                                                        const stage = getWoOperationalStage(wo);
                                                        return (
                                                            <button
                                                                key={wo.id}
                                                                type="button"
                                                                onClick={() => setDetailModal({ daftung: d, wo })}
                                                                className="w-full text-left p-2 rounded-lg bg-surface border border-outline-variant hover:border-primary transition-colors flex items-center justify-between gap-2"
                                                            >
                                                                <div className="min-w-0">
                                                                    <div className="flex items-center gap-1.5">
                                                                        <span className="font-mono font-semibold text-primary truncate">
                                                                            {wo.no_work_order}
                                                                        </span>
                                                                        <StatusBadge label={wo.category} />
                                                                    </div>
                                                                    <div className="flex items-center gap-1.5 mt-1">
                                                                        <StatusBadge
                                                                            label={stage.label}
                                                                            tone={stage.isDone ? 'emerald' : stage.isWarning ? 'rose' : 'indigo'}
                                                                            dot
                                                                        />
                                                                        <span className="font-mono text-[11px] text-on-surface-variant">{wo.progress}%</span>
                                                                    </div>
                                                                </div>
                                                                <ChevronRight className="w-4 h-4 text-primary shrink-0" />
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            ) : permissions['wo'] ? (
                                                <Link
                                                    href="/wo"
                                                    className="inline-flex items-center gap-1 text-primary font-semibold hover:underline"
                                                >
                                                    Belum ada WO — Terbitkan →
                                                </Link>
                                            ) : (
                                                <span className="text-on-surface-variant">Menunggu Admin WO</span>
                                            )}
                                        </td>
                                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (window.confirm(`Hapus Daftung ${d.id}? (Diblokir otomatis jika ada WO)`)) {
                                                        router.delete(`/daftung/${d.id}`, { preserveScroll: true });
                                                    }
                                                }}
                                                aria-label={`Hapus daftung ${d.id}`}
                                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-outline hover:text-rose-700 hover:bg-rose-50"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {filtered.length === 0 && (
                                    <tr>
                                        <td colSpan={10} className="py-8 text-center text-sm text-on-surface-variant">
                                            Tidak ada data Daftar Tunggu pada filter ini.
                                        </td>
                                    </tr>
                                )}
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

            {/* Modal Detail Timeline 7 Tahap Eksekusi WO */}
            {detailModal && (
                <div className="fixed inset-0 z-50 bg-on-surface/45 flex items-center justify-center p-4">
                    <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-surface-lowest border border-outline-variant rounded-2xl shadow-xl">
                        <header className="px-6 py-4 bg-primary text-on-primary flex items-start justify-between gap-4">
                            <div>
                                <p className="font-mono text-[11px] text-accent-soft">
                                    {detailModal.wo.no_work_order} • {detailModal.wo.category}
                                </p>
                                <h2 className="font-headline text-lg font-semibold">
                                    {detailModal.daftung.customer_name}
                                </h2>
                                <p className="text-xs text-on-primary/85">
                                    Vendor: {detailModal.wo.vendor} • Pengawas: {detailModal.wo.supervisor}
                                </p>
                            </div>
                            <button type="button" onClick={() => setDetailModal(null)} className="p-1 hover:opacity-80">
                                <X className="w-5 h-5" />
                            </button>
                        </header>

                        <div className="p-6 flex flex-col gap-5">
                            {(() => {
                                const stage = getWoOperationalStage(detailModal.wo);
                                const timeline = buildTimeline(detailModal.wo);
                                return (
                                    <>
                                        <div className="p-4 rounded-xl bg-surface border border-outline-variant flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <div className="flex items-center gap-1.5 text-sm font-bold text-primary">
                                                    {stage.isWarning ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                                                    {stage.label}
                                                </div>
                                                <p className="text-xs text-on-surface-variant mt-0.5">{stage.hint}</p>
                                            </div>
                                            {permissions[stage.nextHref.replace(/^\//, '')] && (
                                                <Link
                                                    href={stage.nextHref}
                                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                                                >
                                                    {stage.nextLabel}
                                                    <ArrowRight className="w-3.5 h-3.5" />
                                                </Link>
                                            )}
                                        </div>

                                        <ol className="flex flex-col gap-3">
                                            {timeline.map((step, idx) => (
                                                <li key={step.title} className="flex items-start gap-3">
                                                    <span
                                                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                                                            step.state === 'done'
                                                                ? 'bg-primary text-on-primary'
                                                                : step.state === 'warning'
                                                                  ? 'bg-status-alert-bg text-status-alert-text'
                                                                  : step.state === 'active'
                                                                    ? 'bg-primary-container text-primary border border-primary'
                                                                    : 'bg-surface-low text-outline border border-outline-variant'
                                                        }`}
                                                    >
                                                        {step.state === 'done' ? <Check className="w-3.5 h-3.5" /> : step.state === 'warning' ? '!' : idx + 1}
                                                    </span>
                                                    <div className="flex-1 pb-2 border-b border-outline-variant/60">
                                                        <p className={`text-xs font-semibold ${step.state === 'pending' ? 'text-outline' : 'text-on-surface'}`}>
                                                            {step.title}
                                                        </p>
                                                        <p className="text-[11px] text-on-surface-variant">{step.desc}</p>
                                                    </div>
                                                </li>
                                            ))}
                                        </ol>
                                    </>
                                );
                            })()}
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}

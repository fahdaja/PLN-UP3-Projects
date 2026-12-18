import { router, usePage } from '@inertiajs/react';
import { AlertTriangle, Briefcase, CheckCircle2, CheckSquare, FileText, Hammer, RotateCcw, Search, Truck, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { KpiCard } from '@/Shared/Components/KpiCard';
import { PaginationBar, usePagination } from '@/Shared/Components/PaginationBar';
import { StatusBadge } from '@/Shared/Components/StatusBadge';
import { AppLayout } from '@/Shared/Layouts/AppLayout';
import type { SharedPageProps } from '@/types';

interface VendorWo {
    id: string;
    no_work_order: string;
    customer_name: string;
    vendor: string;
    status: string;
    progress: number;
    progress_jasa_locked: boolean | null;
    retur_status: string | null;
    retur_rejection_reason: string | null;
    materials: { idx: number; material: string; unit: string; qty_reksis: number; qty_taken: number | null; qty_installed: number | null; qty_returned: number | null }[];
    jasa_items: { idx: number; deskripsi: string; unit: string; qty_target: number; qty_realisasi: number; catatan?: string | null }[];
    pickups: { id: string; surat_jalan_number: string; date: string; status: string | null; gi_number: string | null; notes?: string | null }[];
}

type FilterMode = 'ALL' | 'SIAP_AMBIL' | 'PROGRES_JASA' | 'RETUR';
type ModalTab = 'tug9' | 'jasa' | 'tug10';

export default function VendorIndex({ workOrders }: { workOrders: VendorWo[] }) {
    const { props } = usePage<SharedPageProps>();
    const isVendor = props.auth.user?.role === 'Vendor';

    const [search, setSearch] = useState('');
    const [filterMode, setFilterMode] = useState<FilterMode>('ALL');
    const [activeWoId, setActiveWoId] = useState<string | null>(null);
    const [tab, setTab] = useState<ModalTab>('tug9');

    const [sjNumber, setSjNumber] = useState('');
    const [sjNotes, setSjNotes] = useState('');
    const [takeMap, setTakeMap] = useState<Record<number, number>>({});
    const [jasaMap, setJasaMap] = useState<Record<number, number>>({});
    const [jasaNoteMap, setJasaNoteMap] = useState<Record<number, string>>({});
    const [slipRetur, setSlipRetur] = useState('');
    const [returNotes, setReturNotes] = useState('');
    const [instMap, setInstMap] = useState<Record<number, number>>({});
    const [retMap, setRetMap] = useState<Record<number, number>>({});

    const filteredWos = useMemo(() => {
        const q = search.trim().toLowerCase();
        return workOrders.filter((wo) => {
            if (filterMode === 'SIAP_AMBIL' && wo.pickups.length > 0 && wo.progress >= 100) return false;
            if (filterMode === 'PROGRES_JASA' && wo.pickups.length === 0) return false;
            if (filterMode === 'RETUR' && !wo.retur_status) return false;
            if (!q) return true;
            return (
                wo.no_work_order.toLowerCase().includes(q) ||
                wo.customer_name.toLowerCase().includes(q) ||
                wo.vendor.toLowerCase().includes(q)
            );
        });
    }, [workOrders, filterMode, search]);

    const pager = usePagination(filteredWos, 10);
    const selected = useMemo(
        () => (activeWoId ? workOrders.find((w) => w.id === activeWoId) ?? null : null),
        [workOrders, activeWoId]
    );

    const kpi = useMemo(() => {
        const totalSj = workOrders.reduce((acc, w) => acc + w.pickups.length, 0);
        const aktifJasa = workOrders.filter((w) => w.progress > 0 && w.progress < 100).length;
        const returAktif = workOrders.filter((w) => Boolean(w.retur_status)).length;
        return { total: workOrders.length, totalSj, aktifJasa, returAktif };
    }, [workOrders]);

    const openModal = (wo: VendorWo, initialTab: ModalTab) => {
        setActiveWoId(wo.id);
        setTab(initialTab);
        setSjNumber('');
        setSjNotes('');
        setTakeMap({});
        setJasaMap({});
        setJasaNoteMap({});
        setSlipRetur('');
        setReturNotes('');
        setInstMap({});
        setRetMap({});
    };

    const submitPickup = () => {
        if (!selected || !sjNumber.trim()) return;
        router.post(
            `/vendor-ambil/${selected.id}/pickup`,
            {
                surat_jalan_number: sjNumber.trim(),
                notes: sjNotes.trim() || null,
                items: selected.materials.map((m) => ({
                    idx: m.idx,
                    qty_take: takeMap[m.idx] ?? Math.max(0, m.qty_reksis - (m.qty_taken ?? 0)),
                })),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSjNumber('');
                    setSjNotes('');
                    setTakeMap({});
                },
            }
        );
    };

    const submitProgress = () => {
        if (!selected) return;
        router.post(
            `/vendor-ambil/${selected.id}/progress`,
            {
                jasa_items: selected.jasa_items.map((j) => ({
                    idx: j.idx,
                    qty_realisasi: jasaMap[j.idx] ?? j.qty_realisasi,
                    catatan: jasaNoteMap[j.idx] ?? j.catatan ?? null,
                })),
            },
            { preserveScroll: true }
        );
    };

    const submitReturn = () => {
        if (!selected || !slipRetur.trim()) return;
        router.post(
            `/vendor-ambil/${selected.id}/return`,
            {
                slip_retur_number: slipRetur.trim(),
                notes: returNotes.trim() || null,
                items: selected.materials.map((m) => ({
                    idx: m.idx,
                    qty_installed: instMap[m.idx] ?? m.qty_installed ?? m.qty_taken ?? 0,
                    qty_returned: retMap[m.idx] ?? m.qty_returned ?? 0,
                })),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSlipRetur('');
                    setReturNotes('');
                },
            }
        );
    };

    const getPrimaryAction = (wo: VendorWo): { label: string; tab: ModalTab } => {
        if (wo.retur_status === 'RETUR_DITOLAK') return { label: 'Revisi Retur TUG-10', tab: 'tug10' };
        if (wo.pickups.length === 0) return { label: 'Catat TUG-9', tab: 'tug9' };
        if (!wo.progress_jasa_locked && wo.progress < 100) return { label: 'Update Jasa', tab: 'jasa' };
        if (!wo.retur_status) return { label: 'Ajukan TUG-10', tab: 'tug10' };
        return { label: 'Detail Eksekusi', tab: 'tug9' };
    };

    return (
        <AppLayout
            title="Pengambilan & Retur Material"
            subtitle="Catat Surat Jalan pengambilan TUG-9, realisasi progres jasa, dan pengembalian sisa material TUG-10"
            moduleName="Vendor"
        >
            <div className="flex flex-col gap-6">
                {/* 4 KPI Cards */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <KpiCard label="Total WO Aktif" value={kpi.total} icon={Briefcase} tone="sky" />
                    <KpiCard label="Surat Jalan (TUG-9)" value={kpi.totalSj} icon={Truck} tone="cyan" />
                    <KpiCard label="Progres Jasa Berjalan" value={kpi.aktifJasa} icon={Hammer} tone="violet" />
                    <KpiCard label="Pengajuan Retur TUG-10" value={kpi.returAktif} icon={RotateCcw} tone="amber" />
                </section>

                {/* Clean Paginated Summary Table */}
                <section className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5 bg-surface border border-outline-variant p-1 rounded-xl">
                            {(
                                [
                                    { id: 'ALL', label: 'Semua WO' },
                                    { id: 'SIAP_AMBIL', label: 'Pengambilan Material' },
                                    { id: 'PROGRES_JASA', label: 'Progres Jasa' },
                                    { id: 'RETUR', label: 'Retur TUG-10' },
                                ] as const
                            ).map((f) => (
                                <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setFilterMode(f.id)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                        filterMode === f.id ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
                                    }`}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>
                        <div className="relative w-full sm:w-72">
                            <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={isVendor ? 'Cari No. WO, pelanggan...' : 'Cari No. WO, pelanggan, vendor...'}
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
                                    {!isVendor && (
                                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Vendor</th>
                                    )}
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Surat Jalan</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Progres Jasa</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Status Retur</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Status</th>
                                    <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant">
                                {pager.paginatedItems.map((wo) => {
                                    const nextAction = getPrimaryAction(wo);
                                    return (
                                        <tr key={wo.id} className="hover:bg-surface-low/60">
                                            <td className="py-3 px-3 font-mono font-semibold text-primary whitespace-nowrap">
                                                {wo.no_work_order}
                                            </td>
                                            <td className="py-3 px-3 font-semibold text-on-surface whitespace-nowrap">
                                                {wo.customer_name}
                                            </td>
                                            {!isVendor && (
                                                <td className="py-3 px-3 text-on-surface-variant whitespace-nowrap">
                                                    {wo.vendor}
                                                </td>
                                            )}
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                <StatusBadge label={`${wo.pickups.length} SJ`} tone={wo.pickups.length > 0 ? 'cyan' : 'slate'} />
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                <div className="flex items-center gap-2 min-w-[100px]">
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
                                                {wo.retur_status ? (
                                                    <StatusBadge label={wo.retur_status} dot />
                                                ) : (
                                                    <span className="text-outline">-</span>
                                                )}
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                <StatusBadge label={wo.status} dot />
                                            </td>
                                            <td className="py-3 px-3 text-right whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => openModal(wo, nextAction.tab)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary font-semibold hover:bg-primary-hover"
                                                >
                                                    {nextAction.label}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {filteredWos.length === 0 && (
                                    <tr>
                                        <td colSpan={isVendor ? 7 : 8} className="py-10 text-center text-on-surface-variant">
                                            Belum ada Work Order aktif yang siap diambil materialnya.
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

            {/* Wide Modal: Eksekusi Vendor (TUG-9, Progres Jasa, Retur TUG-10) */}
            {selected && (
                <div className="fixed inset-0 z-50 bg-on-surface/50 overflow-y-auto p-3 sm:p-5 flex items-start justify-center">
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-4xl my-4 shadow-xl overflow-hidden"
                    >
                        <div className="bg-primary text-on-primary px-6 py-4 flex items-start justify-between gap-4">
                            <div>
                                <span className="font-mono text-xs text-on-primary/80">{selected.no_work_order}</span>
                                <h2 className="font-headline text-lg font-bold leading-snug">{selected.customer_name}</h2>
                                <p className="text-xs text-on-primary/80 mt-0.5">
                                    Status: {selected.status} • Progres Jasa: {selected.progress}%
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActiveWoId(null)}
                                aria-label="Tutup modal eksekusi vendor"
                                className="p-1.5 rounded-lg text-on-primary/80 hover:text-on-primary hover:bg-on-primary/15"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 flex flex-col gap-5">
                            {/* Mini 3-Step Execution Stepper */}
                            <div className="grid grid-cols-3 gap-2">
                                {(
                                    [
                                        {
                                            num: 1,
                                            title: 'Pengambilan TUG-9',
                                            done: selected.pickups.length > 0,
                                            sub: selected.pickups.length > 0 ? `${selected.pickups.length} SJ tercatat` : 'Belum ada SJ',
                                        },
                                        {
                                            num: 2,
                                            title: 'Progres Jasa',
                                            done: Boolean(selected.progress_jasa_locked) || selected.progress >= 100,
                                            sub: selected.progress_jasa_locked ? 'Closeout terkunci' : `${selected.progress}% tercapai`,
                                        },
                                        {
                                            num: 3,
                                            title: 'Retur TUG-10',
                                            done: selected.retur_status === 'DISETUJUI_GUDANG',
                                            sub: selected.retur_status ?? 'Belum diajukan',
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

                            {selected.retur_status === 'RETUR_DITOLAK' && (
                                <div className="p-4 rounded-xl bg-status-alert-bg text-status-alert-text text-xs flex items-center gap-2.5">
                                    <AlertTriangle className="w-4 h-4 shrink-0" />
                                    <span>
                                        <strong>Retur TUG-10 Ditolak Gudang:</strong> {selected.retur_rejection_reason}
                                    </span>
                                </div>
                            )}

                            <div className="flex flex-wrap items-center gap-1.5 bg-surface-low p-1 rounded-xl w-fit">
                                {(
                                    [
                                        { id: 'tug9', label: '1. Pengambilan TUG-9 (SJ)', icon: Truck },
                                        { id: 'jasa', label: '2. Progres Jasa', icon: CheckSquare },
                                        { id: 'tug10', label: '3. Terpasang & Retur TUG-10', icon: RotateCcw },
                                    ] as const
                                ).map((t) => {
                                    const Icon = t.icon;
                                    return (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => setTab(t.id)}
                                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                                                tab === t.id ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
                                            }`}
                                        >
                                            <Icon className="w-3.5 h-3.5" />
                                            {t.label}
                                        </button>
                                    );
                                })}
                            </div>

                            {tab === 'tug9' && (
                                <div className="flex flex-col gap-4">
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                        <input
                                            type="text"
                                            value={sjNumber}
                                            onChange={(e) => setSjNumber(e.target.value)}
                                            placeholder="Nomor Surat Jalan TUG-9 *"
                                            className="px-3 py-2 rounded-lg border border-outline-variant text-xs font-mono"
                                        />
                                        <input
                                            type="text"
                                            value={sjNotes}
                                            onChange={(e) => setSjNotes(e.target.value)}
                                            placeholder="Catatan pengiriman / plat kendaraan (opsional)"
                                            className="px-3 py-2 rounded-lg border border-outline-variant text-xs"
                                        />
                                        <button
                                            type="button"
                                            disabled={!sjNumber.trim()}
                                            onClick={submitPickup}
                                            className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-50"
                                        >
                                            Catat Pengambilan SJ
                                        </button>
                                    </div>
                                    <div className="overflow-x-auto border border-outline-variant rounded-lg">
                                        <table className="w-full text-left text-xs">
                                            <thead>
                                                <tr className="bg-surface-low border-b border-outline-variant">
                                                    <th className="py-2 px-3">Material</th>
                                                    <th className="py-2 px-3 text-right">Reksis</th>
                                                    <th className="py-2 px-3 text-right">Sudah Diambil</th>
                                                    <th className="py-2 px-3 text-right">Ambil Sekarang</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-outline-variant">
                                                {selected.materials.map((m) => (
                                                    <tr key={m.idx}>
                                                        <td className="py-2 px-3 font-medium text-on-surface">{m.material} ({m.unit})</td>
                                                        <td className="py-2 px-3 text-right font-mono">{m.qty_reksis}</td>
                                                        <td className="py-2 px-3 text-right font-mono text-primary">{m.qty_taken ?? 0}</td>
                                                        <td className="py-2 px-3 text-right">
                                                            <input
                                                                type="number"
                                                                min={0}
                                                                value={takeMap[m.idx] ?? Math.max(0, m.qty_reksis - (m.qty_taken ?? 0))}
                                                                onChange={(e) => setTakeMap((p) => ({ ...p, [m.idx]: Number(e.target.value) }))}
                                                                className="w-20 px-2 py-1 rounded border border-outline-variant text-right font-mono"
                                                            />
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    <div className="pt-2">
                                        <h3 className="text-xs font-semibold text-on-surface mb-2 inline-flex items-center gap-1.5">
                                            <FileText className="w-3.5 h-3.5 text-primary" />
                                            Riwayat Surat Jalan ({selected.pickups.length})
                                        </h3>
                                        {selected.pickups.length === 0 ? (
                                            <p className="text-xs text-on-surface-variant">Belum ada Surat Jalan tercatat.</p>
                                        ) : (
                                            <div className="overflow-x-auto border border-outline-variant rounded-lg">
                                                <table className="w-full text-left text-xs">
                                                    <thead>
                                                        <tr className="bg-surface-low border-b border-outline-variant">
                                                            <th className="py-2 px-3 whitespace-nowrap">No. Surat Jalan</th>
                                                            <th className="py-2 px-3 whitespace-nowrap">Tanggal</th>
                                                            <th className="py-2 px-3 whitespace-nowrap">Status Pengawas</th>
                                                            <th className="py-2 px-3 whitespace-nowrap">No. GI Gudang</th>
                                                            <th className="py-2 px-3">Catatan</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-outline-variant">
                                                        {selected.pickups.map((p) => (
                                                            <tr key={p.id}>
                                                                <td className="py-2 px-3 font-mono font-semibold text-primary whitespace-nowrap">{p.surat_jalan_number}</td>
                                                                <td className="py-2 px-3 font-mono text-on-surface-variant whitespace-nowrap">{p.date}</td>
                                                                <td className="py-2 px-3 whitespace-nowrap">
                                                                    <StatusBadge label={p.status ?? 'MENUNGGU_VERIFIKASI'} dot />
                                                                </td>
                                                                <td className="py-2 px-3 font-mono whitespace-nowrap">
                                                                    {p.gi_number ? <StatusBadge label={p.gi_number} tone="emerald" /> : <StatusBadge label="Belum GI" tone="amber" />}
                                                                </td>
                                                                <td className="py-2 px-3 text-on-surface-variant">{p.notes ?? '-'}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            {tab === 'jasa' && (
                                <div className="flex flex-col gap-4">
                                    <div className="overflow-x-auto border border-outline-variant rounded-lg">
                                        <table className="w-full text-left text-xs">
                                            <thead>
                                                <tr className="bg-surface-low border-b border-outline-variant">
                                                    <th className="py-2 px-3">Uraian Pekerjaan Jasa</th>
                                                    <th className="py-2 px-3 text-right">Target</th>
                                                    <th className="py-2 px-3 text-right">Realisasi</th>
                                                    <th className="py-2 px-3">Catatan Lapangan</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-outline-variant">
                                                {selected.jasa_items.map((j) => (
                                                    <tr key={j.idx}>
                                                        <td className="py-2 px-3 font-medium text-on-surface">{j.deskripsi} ({j.unit})</td>
                                                        <td className="py-2 px-3 text-right font-mono">{j.qty_target}</td>
                                                        <td className="py-2 px-3 text-right">
                                                            <input
                                                                type="number"
                                                                step="0.001"
                                                                disabled={Boolean(selected.progress_jasa_locked)}
                                                                value={jasaMap[j.idx] ?? j.qty_realisasi}
                                                                onChange={(e) => setJasaMap((p) => ({ ...p, [j.idx]: Number(e.target.value) }))}
                                                                className="w-24 px-2 py-1 rounded border border-outline-variant text-right font-mono disabled:bg-surface-low"
                                                            />
                                                        </td>
                                                        <td className="py-2 px-3">
                                                            <input
                                                                type="text"
                                                                disabled={Boolean(selected.progress_jasa_locked)}
                                                                value={jasaNoteMap[j.idx] ?? j.catatan ?? ''}
                                                                onChange={(e) => setJasaNoteMap((p) => ({ ...p, [j.idx]: e.target.value }))}
                                                                placeholder="Keterangan progres..."
                                                                className="w-full px-2 py-1 rounded border border-outline-variant text-xs disabled:bg-surface-low"
                                                            />
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    <div className="flex justify-end">
                                        <button
                                            type="button"
                                            disabled={Boolean(selected.progress_jasa_locked)}
                                            onClick={submitProgress}
                                            className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-50"
                                        >
                                            {selected.progress_jasa_locked ? 'Progres Jasa Terkunci (Closeout)' : 'Kirim Realisasi Jasa'}
                                        </button>
                                    </div>
                                </div>
                            )}

                            {tab === 'tug10' && (
                                <div className="flex flex-col gap-4">
                                    {selected.retur_status && (
                                        <div className="px-3.5 py-2 rounded-lg bg-primary-container text-primary text-xs font-semibold">
                                            Status Retur Saat Ini: {selected.retur_status}
                                        </div>
                                    )}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                        <input
                                            type="text"
                                            value={slipRetur}
                                            onChange={(e) => setSlipRetur(e.target.value)}
                                            placeholder="Nomor Slip Retur TUG-10 *"
                                            className="px-3 py-2 rounded-lg border border-outline-variant text-xs font-mono"
                                        />
                                        <input
                                            type="text"
                                            value={returNotes}
                                            onChange={(e) => setReturNotes(e.target.value)}
                                            placeholder="Catatan kondisi material retur (opsional)"
                                            className="px-3 py-2 rounded-lg border border-outline-variant text-xs"
                                        />
                                        <button
                                            type="button"
                                            disabled={!slipRetur.trim()}
                                            onClick={submitReturn}
                                            className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-50"
                                        >
                                            Ajukan TUG-10 ke Pengawas
                                        </button>
                                    </div>
                                    <div className="overflow-x-auto border border-outline-variant rounded-lg">
                                        <table className="w-full text-left text-xs">
                                            <thead>
                                                <tr className="bg-surface-low border-b border-outline-variant">
                                                    <th className="py-2 px-3">Material</th>
                                                    <th className="py-2 px-3 text-right">Diambil</th>
                                                    <th className="py-2 px-3 text-right">Terpasang</th>
                                                    <th className="py-2 px-3 text-right">Sisa Retur</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-outline-variant">
                                                {selected.materials.map((m) => {
                                                    const taken = m.qty_taken ?? 0;
                                                    const inst = instMap[m.idx] ?? m.qty_installed ?? taken;
                                                    const autoRet = Math.max(0, taken - inst);
                                                    return (
                                                        <tr key={m.idx}>
                                                            <td className="py-2 px-3 font-medium text-on-surface">{m.material} ({m.unit})</td>
                                                            <td className="py-2 px-3 text-right font-mono">{taken}</td>
                                                            <td className="py-2 px-3 text-right">
                                                                <input
                                                                    type="number"
                                                                    min={0}
                                                                    value={inst}
                                                                    onChange={(e) => {
                                                                        const val = Number(e.target.value);
                                                                        setInstMap((p) => ({ ...p, [m.idx]: val }));
                                                                        setRetMap((p) => ({ ...p, [m.idx]: Math.max(0, taken - val) }));
                                                                    }}
                                                                    className="w-20 px-2 py-1 rounded border border-outline-variant text-right font-mono"
                                                                />
                                                            </td>
                                                            <td className="py-2 px-3 text-right">
                                                                <input
                                                                    type="number"
                                                                    min={0}
                                                                    value={retMap[m.idx] ?? m.qty_returned ?? autoRet}
                                                                    onChange={(e) => setRetMap((p) => ({ ...p, [m.idx]: Number(e.target.value) }))}
                                                                    className="w-20 px-2 py-1 rounded border border-outline-variant text-right font-mono"
                                                                />
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}

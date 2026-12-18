import { router, usePage } from '@inertiajs/react';
import { CheckCircle2, FileWarning, PackageCheck, Printer, RotateCcw, Search, Trash2, Truck, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { KpiCard } from '@/Shared/Components/KpiCard';
import { PaginationBar, usePagination } from '@/Shared/Components/PaginationBar';
import { StatusBadge } from '@/Shared/Components/StatusBadge';
import { AppLayout } from '@/Shared/Layouts/AppLayout';
import type { SharedPageProps } from '@/types';

interface PickupRow {
    id: string;
    wo_id: string;
    no_work_order: string;
    customer_name: string;
    vendor_name: string;
    surat_jalan_number: string;
    date: string;
    gi_number: string | null;
    status: string | null;
}

interface ReturnWoRow {
    id: string;
    no_work_order: string;
    customer_name: string;
    vendor: string;
    slip_retur_number: string | null;
    retur_gi_number: string | null;
    retur_status: string | null;
    return_materials: { idx: number; kode: string | null; material: string; unit: string; qty_returned: number; qty_returned_accepted: number | null; retur_condition_note: string | null }[];
}

export default function MutationsIndex({ pickups, returns }: { pickups: PickupRow[]; returns: ReturnWoRow[] }) {
    const { props } = usePage<SharedPageProps>();
    const isSuperAdmin = props.auth.user?.role === 'Super Admin';
    const canManageWarehouse = Boolean(props.auth.actions?.['warehouse.manage']);

    const [tab, setTab] = useState<'tug9' | 'tug10'>('tug9');
    const [search, setSearch] = useState('');
    const [outFilter, setOutFilter] = useState<'ALL' | 'BELUM_GI' | 'SUDAH_GI'>('ALL');
    const [inFilter, setInFilter] = useState<'ALL' | 'MENUNGGU_GUDANG' | 'DISETUJUI_GUDANG' | 'RETUR_DITOLAK'>('ALL');

    const [giModalTarget, setGiModalTarget] = useState<PickupRow | null>(null);
    const [giModalValue, setGiModalValue] = useState('');
    const [returModalId, setReturModalId] = useState<string | null>(null);
    const [retGiInputs, setRetGiInputs] = useState<Record<string, string>>({});
    const [accInputs, setAccInputs] = useState<Record<string, number>>({});
    const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});

    // Modal Tolak Retur
    const [rejectTarget, setRejectTarget] = useState<ReturnWoRow | null>(null);
    const [rejectReason, setRejectReason] = useState('');

    // Modal Cetak Berita Acara Retur TUG-10
    const [printTarget, setPrintTarget] = useState<ReturnWoRow | null>(null);

    const kpi = useMemo(() => {
        const belumGi = pickups.filter((p) => !p.gi_number).length;
        const menungguRetur = returns.filter((r) => r.retur_status === 'MENUNGGU_GUDANG').length;
        const disetujuiRetur = returns.filter((r) => r.retur_status === 'DISETUJUI_GUDANG').length;
        return { totalSj: pickups.length, belumGi, menungguRetur, disetujuiRetur };
    }, [pickups, returns]);

    const filteredPickups = useMemo(() => {
        const q = search.trim().toLowerCase();
        return pickups.filter((p) => {
            if (outFilter === 'BELUM_GI' && Boolean(p.gi_number)) return false;
            if (outFilter === 'SUDAH_GI' && !p.gi_number) return false;
            if (!q) return true;
            return (
                p.surat_jalan_number.toLowerCase().includes(q) ||
                p.no_work_order.toLowerCase().includes(q) ||
                p.customer_name.toLowerCase().includes(q) ||
                p.vendor_name.toLowerCase().includes(q)
            );
        });
    }, [pickups, outFilter, search]);

    const pickupPager = usePagination(filteredPickups, 10);

    const filteredReturns = useMemo(() => {
        const q = search.trim().toLowerCase();
        return returns.filter((r) => {
            if (inFilter !== 'ALL' && r.retur_status !== inFilter) return false;
            if (!q) return true;
            return (
                r.no_work_order.toLowerCase().includes(q) ||
                r.customer_name.toLowerCase().includes(q) ||
                r.vendor.toLowerCase().includes(q) ||
                (r.slip_retur_number ?? '').toLowerCase().includes(q)
            );
        });
    }, [returns, inFilter, search]);

    const returnPager = usePagination(filteredReturns, 10);
    const activeReturn = useMemo(
        () => (returModalId ? returns.find((r) => r.id === returModalId) ?? null : null),
        [returns, returModalId]
    );

    const openGiModal = (p: PickupRow) => {
        setGiModalTarget(p);
        setGiModalValue(p.gi_number ?? '');
    };

    const submitGiModal = () => {
        if (!giModalTarget || !giModalValue.trim()) return;
        router.post(
            `/mutasi-material/gi/${giModalTarget.id}`,
            { gi_number: giModalValue.trim() },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setGiModalTarget(null);
                    setGiModalValue('');
                },
            }
        );
    };

    const confirmReject = () => {
        if (!rejectTarget || !rejectReason.trim()) return;
        router.post(
            `/mutasi-material/retur/${rejectTarget.id}/reject`,
            { reason: rejectReason.trim() },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRejectTarget(null);
                    setRejectReason('');
                },
            }
        );
    };

    return (
        <AppLayout
            title="Mutasi Gudang (TUG-9 & TUG-10)"
            subtitle="Pencatatan Nomor Good Issue (GI) SAP, verifikasi retur fisik material, dan cetak Berita Acara TUG-10"
            moduleName="Warehouse"
        >
            <div className="flex flex-col gap-6">
                {/* KPI Strip */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <KpiCard label="Total SJ Keluar (TUG-9)" value={kpi.totalSj} icon={Truck} tone="sky" />
                    <KpiCard label="SJ Belum Input GI SAP" value={kpi.belumGi} icon={FileWarning} tone="amber" />
                    <KpiCard label="Retur Menunggu Gudang" value={kpi.menungguRetur} icon={RotateCcw} tone="violet" />
                    <KpiCard label="Retur Disetujui Gudang" value={kpi.disetujuiRetur} icon={PackageCheck} tone="emerald" />
                </section>

                {/* Main Tab + Search */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 bg-surface-lowest p-1.5 rounded-xl border border-outline-variant w-fit">
                        <button
                            type="button"
                            onClick={() => setTab('tug9')}
                            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold ${
                                tab === 'tug9' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface-low'
                            }`}
                        >
                            <PackageCheck className="w-4 h-4" />
                            Barang Keluar TUG-9 ({pickups.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setTab('tug10')}
                            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold ${
                                tab === 'tug10' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface-low'
                            }`}
                        >
                            <RotateCcw className="w-4 h-4" />
                            Barang Masuk TUG-10 ({returns.length})
                        </button>
                    </div>

                    <div className="relative w-full sm:w-72">
                        <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari SJ, No. WO, pelanggan, vendor..."
                            className="w-full pl-9 pr-3 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs focus:border-primary focus:outline-none"
                        />
                    </div>
                </div>

                {tab === 'tug9' && (
                    <div className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {(
                                [
                                    { id: 'ALL', label: 'Semua SJ' },
                                    { id: 'BELUM_GI', label: 'Belum GI SAP' },
                                    { id: 'SUDAH_GI', label: 'Sudah GI SAP' },
                                ] as const
                            ).map((f) => (
                                <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setOutFilter(f.id)}
                                    className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                                        outFilter === f.id
                                            ? 'bg-primary-container border-primary text-primary'
                                            : 'border-outline-variant text-on-surface-variant hover:bg-surface-low'
                                    }`}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>

                        <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                    <tr className="bg-surface-low border-b border-outline-variant">
                                        <th className="py-2.5 px-3 whitespace-nowrap">No. Surat Jalan</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">No. WO</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">Tanggal</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">Pelanggan</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">Vendor</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">Verif Pengawas</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">Status GI</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">Nomor GI SAP</th>
                                        <th className="py-2.5 px-3 text-right whitespace-nowrap">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-outline-variant">
                                    {pickupPager.paginatedItems.map((p) => (
                                        <tr key={p.id} className="hover:bg-surface-low/60">
                                            <td className="py-2.5 px-3 font-mono font-semibold text-primary whitespace-nowrap">{p.surat_jalan_number}</td>
                                            <td className="py-2.5 px-3 font-mono text-on-surface whitespace-nowrap">{p.no_work_order}</td>
                                            <td className="py-2.5 px-3 font-mono text-on-surface-variant whitespace-nowrap">{p.date}</td>
                                            <td className="py-2.5 px-3 font-semibold text-on-surface whitespace-nowrap">{p.customer_name}</td>
                                            <td className="py-2.5 px-3 text-on-surface-variant whitespace-nowrap">{p.vendor_name}</td>
                                            <td className="py-2.5 px-3 whitespace-nowrap">
                                                <StatusBadge label={p.status ?? 'MENUNGGU'} dot />
                                            </td>
                                            <td className="py-2.5 px-3 whitespace-nowrap">
                                                <StatusBadge label={p.gi_number ? 'Sudah GI' : 'Belum GI'} dot />
                                            </td>
                                            <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                                {p.gi_number ? (
                                                    <span className="font-semibold text-on-surface">{p.gi_number}</span>
                                                ) : (
                                                    <span className="text-outline">-</span>
                                                )}
                                            </td>
                                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-1.5">
                                                    {canManageWarehouse ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => openGiModal(p)}
                                                            className="px-3 py-1.5 rounded-lg bg-primary text-on-primary font-semibold hover:bg-primary-hover"
                                                        >
                                                            {p.gi_number ? 'Ubah GI' : 'Input GI SAP'}
                                                        </button>
                                                    ) : (
                                                        <span className="text-outline">-</span>
                                                    )}
                                                    {isSuperAdmin && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                if (window.confirm(`Hapus transaksi SJ ${p.surat_jalan_number}? Qty material diambil akan di-rollback.`)) {
                                                                    router.delete(`/mutasi-material/pickup/${p.id}`, { preserveScroll: true });
                                                                }
                                                            }}
                                                            title={`Hapus transaksi ${p.surat_jalan_number}`}
                                                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-outline hover:text-rose-700 hover:bg-rose-50"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {filteredPickups.length === 0 && (
                                        <tr>
                                            <td colSpan={9} className="py-8 text-center text-on-surface-variant">
                                                Tidak ada transaksi pengambilan TUG-9 pada filter ini.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <PaginationBar
                            page={pickupPager.page}
                            pageSize={pickupPager.pageSize}
                            totalItems={pickupPager.totalItems}
                            totalPages={pickupPager.totalPages}
                            startIndex={pickupPager.startIndex}
                            endIndex={pickupPager.endIndex}
                            onPageChange={pickupPager.setPage}
                            onPageSizeChange={pickupPager.setPageSize}
                        />
                    </div>
                )}

                {tab === 'tug10' && (
                    <div className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {(
                                [
                                    { id: 'ALL', label: 'Semua Retur' },
                                    { id: 'MENUNGGU_GUDANG', label: 'Menunggu Gudang' },
                                    { id: 'DISETUJUI_GUDANG', label: 'Disetujui' },
                                    { id: 'RETUR_DITOLAK', label: 'Ditolak' },
                                ] as const
                            ).map((f) => (
                                <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setInFilter(f.id)}
                                    className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                                        inFilter === f.id
                                            ? 'bg-primary-container border-primary text-primary'
                                            : 'border-outline-variant text-on-surface-variant hover:bg-surface-low'
                                    }`}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>

                        <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                    <tr className="bg-surface-low border-b border-outline-variant">
                                        <th className="py-2.5 px-3 whitespace-nowrap">No. WO</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">Slip Retur TUG-10</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">Pelanggan</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">Vendor</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">Item Retur</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">GI Retur SAP</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                                        <th className="py-2.5 px-3 text-right whitespace-nowrap">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-outline-variant">
                                    {returnPager.paginatedItems.map((wo) => (
                                        <tr key={wo.id} className="hover:bg-surface-low/60">
                                            <td className="py-3 px-3 font-mono font-semibold text-primary whitespace-nowrap">{wo.no_work_order}</td>
                                            <td className="py-3 px-3 font-mono whitespace-nowrap">{wo.slip_retur_number ?? '-'}</td>
                                            <td className="py-3 px-3 font-semibold text-on-surface whitespace-nowrap">{wo.customer_name}</td>
                                            <td className="py-3 px-3 text-on-surface-variant whitespace-nowrap">{wo.vendor}</td>
                                            <td className="py-3 px-3 font-mono whitespace-nowrap">{wo.return_materials.length} item</td>
                                            <td className="py-3 px-3 font-mono whitespace-nowrap">{wo.retur_gi_number ?? '-'}</td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                <StatusBadge label={wo.retur_status ?? '-'} dot />
                                            </td>
                                            <td className="py-3 px-3 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setPrintTarget(wo)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant text-on-surface hover:bg-surface-low font-semibold"
                                                    >
                                                        <Printer className="w-3.5 h-3.5 text-primary" />
                                                        BA
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setReturModalId(wo.id)}
                                                        className="px-3 py-1.5 rounded-lg bg-primary text-on-primary font-semibold hover:bg-primary-hover"
                                                    >
                                                        {canManageWarehouse && wo.retur_status === 'MENUNGGU_GUDANG' ? 'Verifikasi Retur' : 'Detail Retur'}
                                                    </button>
                                                    {isSuperAdmin && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                if (window.confirm(`Hapus data retur TUG-10 untuk WO ${wo.no_work_order}?`)) {
                                                                    router.delete(`/mutasi-material/retur/${wo.id}`, { preserveScroll: true });
                                                                }
                                                            }}
                                                            title={`Hapus retur ${wo.no_work_order}`}
                                                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-outline hover:text-rose-700 hover:bg-rose-50"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {filteredReturns.length === 0 && (
                                        <tr>
                                            <td colSpan={8} className="py-8 text-center text-on-surface-variant">
                                                Belum ada pengajuan retur TUG-10 pada filter ini.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <PaginationBar
                            page={returnPager.page}
                            pageSize={returnPager.pageSize}
                            totalItems={returnPager.totalItems}
                            totalPages={returnPager.totalPages}
                            startIndex={returnPager.startIndex}
                            endIndex={returnPager.endIndex}
                            onPageChange={returnPager.setPage}
                            onPageSizeChange={returnPager.setPageSize}
                        />
                    </div>
                )}
            </div>

            {/* Modal Input GI SAP (TUG-9) */}
            {giModalTarget && (
                <div className="fixed inset-0 z-40 bg-on-surface/50 flex items-center justify-center p-4">
                    <div className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
                        <div className="bg-primary text-on-primary px-5 py-4 flex items-center justify-between">
                            <div>
                                <p className="font-mono text-[11px] text-on-primary/80">{giModalTarget.surat_jalan_number}</p>
                                <h3 className="font-headline text-base font-bold">Input Nomor Good Issue (GI) SAP</h3>
                            </div>
                            <button type="button" onClick={() => setGiModalTarget(null)} className="p-1 text-on-primary/80 hover:text-on-primary">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-5 flex flex-col gap-4">
                            <div className="p-3 rounded-lg bg-surface border border-outline-variant text-xs grid grid-cols-2 gap-2">
                                <div><span className="text-on-surface-variant">No. WO:</span> <strong className="font-mono">{giModalTarget.no_work_order}</strong></div>
                                <div><span className="text-on-surface-variant">Tanggal SJ:</span> <strong className="font-mono">{giModalTarget.date}</strong></div>
                                <div className="col-span-2"><span className="text-on-surface-variant">Pelanggan:</span> <strong>{giModalTarget.customer_name}</strong></div>
                                <div className="col-span-2"><span className="text-on-surface-variant">Vendor:</span> <strong>{giModalTarget.vendor_name}</strong></div>
                            </div>
                            <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant">
                                Nomor Good Issue (GI) SAP *
                                <input
                                    type="text"
                                    value={giModalValue}
                                    onChange={(e) => setGiModalValue(e.target.value)}
                                    placeholder="Contoh: 4900123456"
                                    className="px-3 py-2 rounded-lg border border-outline-variant font-mono text-sm text-on-surface focus:border-primary focus:outline-none"
                                />
                            </label>
                            <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => setGiModalTarget(null)} className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold">
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    disabled={!giModalValue.trim()}
                                    onClick={submitGiModal}
                                    className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-50"
                                >
                                    Simpan GI SAP
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Wide Detail Modal: Verifikasi Retur Fisik TUG-10 */}
            {activeReturn && (
                <div className="fixed inset-0 z-40 bg-on-surface/50 overflow-y-auto p-3 sm:p-5 flex items-start justify-center">
                    <div className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-4xl my-4 shadow-xl overflow-hidden">
                        <header className="bg-primary text-on-primary px-6 py-4 flex items-start justify-between gap-3">
                            <div>
                                <span className="font-mono text-xs text-on-primary/80">
                                    {activeReturn.no_work_order} · Slip {activeReturn.slip_retur_number ?? '-'}
                                </span>
                                <h3 className="font-headline text-lg font-bold leading-snug">{activeReturn.customer_name}</h3>
                                <p className="text-xs text-on-primary/80 mt-0.5">{activeReturn.vendor}</p>
                            </div>
                            <button type="button" onClick={() => setReturModalId(null)} className="p-1.5 rounded-lg text-on-primary/80 hover:text-on-primary hover:bg-on-primary/15">
                                <X className="w-5 h-5" />
                            </button>
                        </header>
                        <div className="p-6 flex flex-col gap-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <StatusBadge label={activeReturn.retur_status ?? '-'} dot />
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setPrintTarget(activeReturn)}
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-low"
                                    >
                                        <Printer className="w-3.5 h-3.5 text-primary" />
                                        Cetak BA TUG-10
                                    </button>
                                    <input
                                        type="text"
                                        value={retGiInputs[activeReturn.id] ?? activeReturn.retur_gi_number ?? ''}
                                        onChange={(e) => setRetGiInputs((p) => ({ ...p, [activeReturn.id]: e.target.value }))}
                                        placeholder="GI Retur SAP (opsional)"
                                        className="px-3 py-2 rounded-lg border border-outline-variant font-mono text-xs"
                                    />
                                </div>
                            </div>

                            <div className="overflow-x-auto border border-outline-variant rounded-lg">
                                <table className="w-full text-left text-xs">
                                    <thead>
                                        <tr className="bg-surface-low border-b border-outline-variant">
                                            <th className="py-2 px-3">Material</th>
                                            <th className="py-2 px-3 text-right">Dilaporkan</th>
                                            <th className="py-2 px-3 text-right">Layak Masuk Rak (Parsial)</th>
                                            <th className="py-2 px-3">Catatan Kondisi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-outline-variant">
                                        {activeReturn.return_materials.map((m) => {
                                            const key = `${activeReturn.id}-${m.idx}`;
                                            return (
                                                <tr key={key}>
                                                    <td className="py-2 px-3 font-medium text-on-surface">{m.material} ({m.unit})</td>
                                                    <td className="py-2 px-3 text-right font-mono">{m.qty_returned}</td>
                                                    <td className="py-2 px-3 text-right">
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            max={m.qty_returned}
                                                            disabled={!canManageWarehouse}
                                                            value={accInputs[key] ?? m.qty_returned_accepted ?? m.qty_returned}
                                                            onChange={(e) => setAccInputs((p) => ({ ...p, [key]: Number(e.target.value) }))}
                                                            className="w-20 px-2 py-1 rounded border border-outline-variant text-right font-mono disabled:bg-surface-low"
                                                        />
                                                    </td>
                                                    <td className="py-2 px-3">
                                                        <input
                                                            type="text"
                                                            disabled={!canManageWarehouse}
                                                            value={noteInputs[key] ?? m.retur_condition_note ?? ''}
                                                            onChange={(e) => setNoteInputs((p) => ({ ...p, [key]: e.target.value }))}
                                                            placeholder="Layak pakai / rusak sebagian"
                                                            className="w-full px-2 py-1 rounded border border-outline-variant text-xs disabled:bg-surface-low"
                                                        />
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {canManageWarehouse && (
                                <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setRejectTarget(activeReturn);
                                            setRejectReason('');
                                        }}
                                        className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold hover:bg-surface-low"
                                    >
                                        Tolak Retur
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            router.post(
                                                `/mutasi-material/retur/${activeReturn.id}/accept`,
                                                {
                                                    retur_gi_number: retGiInputs[activeReturn.id] ?? activeReturn.retur_gi_number ?? null,
                                                    items: activeReturn.return_materials.map((m) => ({
                                                        idx: m.idx,
                                                        qty_returned_accepted: accInputs[`${activeReturn.id}-${m.idx}`] ?? m.qty_returned_accepted ?? m.qty_returned,
                                                        retur_condition_note: noteInputs[`${activeReturn.id}-${m.idx}`] ?? m.retur_condition_note ?? null,
                                                    })),
                                                },
                                                {
                                                    preserveScroll: true,
                                                    onSuccess: () => setReturModalId(null),
                                                }
                                            )
                                        }
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                                    >
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        Setujui Retur Fisik (TUG-10)
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Tolak Retur */}
            {rejectTarget && (
                <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-4">
                    <div className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-md p-6 flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-headline text-base font-semibold text-on-surface">Tolak Retur TUG-10</h3>
                            <button type="button" onClick={() => setRejectTarget(null)} className="text-on-surface-variant">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <p className="text-xs text-on-surface-variant">
                            Penolakan retur untuk <strong className="text-on-surface">{rejectTarget.no_work_order}</strong> akan mengembalikan status ke Vendor untuk perbaikan.
                        </p>
                        <textarea
                            rows={3}
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            placeholder="Tuliskan alasan penolakan (mis. fisik material tidak sesuai slip / jumlah kurang)..."
                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-xs focus:border-primary focus:outline-none"
                        />
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setRejectTarget(null)} className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold">
                                Batal
                            </button>
                            <button
                                type="button"
                                disabled={!rejectReason.trim()}
                                onClick={confirmReject}
                                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold disabled:opacity-50"
                            >
                                Konfirmasi Tolak
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Pratinjau Cetak Berita Acara Retur TUG-10 */}
            {printTarget && (
                <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-4">
                    <div className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-2xl p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
                            <div>
                                <p className="text-[11px] font-mono text-primary font-semibold">PT PLN (PERSERO) UP3 BANTEN SELATAN</p>
                                <h3 className="font-headline text-base font-bold text-on-surface">Berita Acara Serah Terima Retur Material (TUG-10)</h3>
                            </div>
                            <button type="button" onClick={() => setPrintTarget(null)} className="text-on-surface-variant">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs bg-surface-low p-3 rounded-lg">
                            <div><span className="text-on-surface-variant">No. Work Order:</span> <strong className="font-mono">{printTarget.no_work_order}</strong></div>
                            <div><span className="text-on-surface-variant">No. Slip TUG-10:</span> <strong className="font-mono">{printTarget.slip_retur_number ?? '-'}</strong></div>
                            <div><span className="text-on-surface-variant">Pelanggan:</span> <strong>{printTarget.customer_name}</strong></div>
                            <div><span className="text-on-surface-variant">Vendor:</span> <strong>{printTarget.vendor}</strong></div>
                            <div><span className="text-on-surface-variant">GI Retur SAP:</span> <strong className="font-mono">{printTarget.retur_gi_number ?? '-'}</strong></div>
                            <div><span className="text-on-surface-variant">Status:</span> <strong>{printTarget.retur_status}</strong></div>
                        </div>
                        <table className="w-full text-left border border-outline-variant text-xs">
                            <thead>
                                <tr className="bg-surface-low border-b border-outline-variant">
                                    <th className="py-2 px-3">Material</th>
                                    <th className="py-2 px-3 text-right">Dilaporkan</th>
                                    <th className="py-2 px-3 text-right">Diterima Gudang</th>
                                    <th className="py-2 px-3">Kondisi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant">
                                {printTarget.return_materials.map((m) => (
                                    <tr key={m.idx}>
                                        <td className="py-2 px-3">{m.material} ({m.unit})</td>
                                        <td className="py-2 px-3 text-right font-mono">{m.qty_returned}</td>
                                        <td className="py-2 px-3 text-right font-mono">{m.qty_returned_accepted ?? m.qty_returned}</td>
                                        <td className="py-2 px-3">{m.retur_condition_note ?? 'Layak pakai'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div className="flex justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setPrintTarget(null)} className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold">
                                Tutup
                            </button>
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                            >
                                <Printer className="w-3.5 h-3.5" />
                                Cetak Dokumen
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}

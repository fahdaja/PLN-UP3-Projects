import { router, usePage } from '@inertiajs/react';
import { ArrowLeftRight, ClipboardCheck, Clock, PackageCheck, PauseCircle, PlayCircle, Save, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { KpiCard } from '@/Shared/Components/KpiCard';
import { PaginationBar, usePagination } from '@/Shared/Components/PaginationBar';
import { StatusBadge } from '@/Shared/Components/StatusBadge';
import { AppLayout } from '@/Shared/Layouts/AppLayout';
import type { SharedPageProps } from '@/types';

interface WoMat {
    idx: number;
    kode: string | null;
    material: string;
    qty_reksis: number;
    qty_reserved_sap: number | null;
    qty_reserved_non_sap: number | null;
    unit: string;
    is_substituted?: boolean | null;
    original_material?: string | null;
    substitution_reason?: string | null;
}

interface WoRow {
    id: string;
    no_work_order: string;
    customer_name: string;
    vendor: string;
    category: string;
    reservation_status: string;
    reservation_number: string | null;
    reservation_number_non_stock: string | null;
    reservation_notes?: string | null;
    is_hold: boolean | null;
    hold_reason?: string | null;
    materials: WoMat[];
}

interface StockInfo {
    code: string;
    name: string;
    qty_fisik: number;
    qty_alokasi: number;
    qty_sisa: number;
    unit: string;
    status: string;
}

type FilterTab = 'ALL' | 'BELUM' | 'TERRESERVASI' | 'HOLD';

export default function ReservationIndex({
    workOrders,
    stocksByCode,
}: {
    workOrders: WoRow[];
    stocksByCode: Record<string, StockInfo>;
}) {
    const { props } = usePage<SharedPageProps>();
    const canManageReservation = Boolean(props.auth.actions?.['reservation.manage']);

    const [search, setSearch] = useState('');
    const [filterTab, setFilterTab] = useState<FilterTab>('ALL');
    const [activeWoId, setActiveWoId] = useState<string | null>(null);

    const filteredWos = useMemo(() => {
        const q = search.trim().toLowerCase();
        return workOrders.filter((wo) => {
            if (filterTab === 'HOLD' && !wo.is_hold) return false;
            if (filterTab === 'BELUM' && (wo.is_hold || wo.reservation_status !== 'Belum Reservasi')) return false;
            if (filterTab === 'TERRESERVASI' && (wo.is_hold || wo.reservation_status === 'Belum Reservasi')) return false;
            if (!q) return true;
            return (
                wo.no_work_order.toLowerCase().includes(q) ||
                wo.customer_name.toLowerCase().includes(q) ||
                wo.vendor.toLowerCase().includes(q) ||
                (wo.reservation_number ?? '').toLowerCase().includes(q)
            );
        });
    }, [workOrders, filterTab, search]);

    const pager = usePagination(filteredWos, 10);
    const selected = useMemo(
        () => (activeWoId ? workOrders.find((w) => w.id === activeWoId) ?? null : null),
        [workOrders, activeWoId]
    );

    const [rsvSapNo, setRsvSapNo] = useState('');
    const [rsvNonSapNo, setRsvNonSapNo] = useState('');
    const [rsvNotes, setRsvNotes] = useState('');
    const [sapMap, setSapMap] = useState<Record<number, number>>({});
    const [nonSapMap, setNonSapMap] = useState<Record<number, number>>({});

    // Hold modal state
    const [holdModalOpen, setHoldModalOpen] = useState(false);
    const [holdReason, setHoldReason] = useState('');

    // Substitution modal state
    const [subTarget, setSubTarget] = useState<WoMat | null>(null);
    const [subNewCode, setSubNewCode] = useState('');
    const [subNewMaterial, setSubNewMaterial] = useState('');
    const [subReason, setSubReason] = useState('');

    const stockList = useMemo(() => Object.values(stocksByCode), [stocksByCode]);

    const kpi = useMemo(() => {
        let belum = 0;
        let terreservasi = 0;
        let hold = 0;
        for (const w of workOrders) {
            if (w.is_hold) hold++;
            else if (w.reservation_status === 'Belum Reservasi') belum++;
            else terreservasi++;
        }
        return { total: workOrders.length, belum, terreservasi, hold };
    }, [workOrders]);

    const openDetailModal = (wo: WoRow) => {
        setActiveWoId(wo.id);
        setRsvSapNo(wo.reservation_number ?? '');
        setRsvNonSapNo(wo.reservation_number_non_stock ?? '');
        setRsvNotes(wo.reservation_notes ?? '');
        setSapMap({});
        setNonSapMap({});
    };

    const handleReserve = () => {
        if (!selected) return;
        router.post(
            `/reservasi-material/${selected.id}/reserve`,
            {
                reservation_number: rsvSapNo || null,
                reservation_number_non_stock: rsvNonSapNo || null,
                notes: rsvNotes || null,
                items: selected.materials.map((m) => ({
                    idx: m.idx,
                    qty_sap: sapMap[m.idx] ?? m.qty_reserved_sap ?? m.qty_reksis,
                    qty_non_sap: nonSapMap[m.idx] ?? m.qty_reserved_non_sap ?? 0,
                })),
            },
            { preserveScroll: true }
        );
    };

    const handleConfirmHold = () => {
        if (!selected) return;
        router.post(
            `/reservasi-material/${selected.id}/hold`,
            { hold: true, reason: holdReason.trim() || 'Hold sementara oleh Perencanaan / Gudang' },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setHoldModalOpen(false);
                    setHoldReason('');
                },
            }
        );
    };

    const handleUnhold = () => {
        if (!selected) return;
        router.post(`/reservasi-material/${selected.id}/hold`, { hold: false, reason: null }, { preserveScroll: true });
    };

    const openSubModal = (mat: WoMat) => {
        setSubTarget(mat);
        setSubNewCode('');
        setSubNewMaterial('');
        setSubReason('');
    };

    const handleConfirmSub = () => {
        if (!selected || !subTarget || !subNewCode.trim() || !subNewMaterial.trim() || !subReason.trim()) return;
        router.post(
            `/reservasi-material/${selected.id}/substitute`,
            {
                idx: subTarget.idx,
                new_code: subNewCode.trim(),
                new_material: subNewMaterial.trim(),
                reason: subReason.trim(),
            },
            {
                preserveScroll: true,
                onSuccess: () => setSubTarget(null),
            }
        );
    };

    const getActionLabel = (wo: WoRow): string => {
        if (!canManageReservation) return 'Lihat Detail';
        if (wo.is_hold) return 'Kelola Hold';
        if (wo.reservation_status === 'Belum Reservasi') return 'Proses Reservasi';
        return 'Kelola Reservasi';
    };

    return (
        <AppLayout
            title="Reservasi Material (SAP / Non-SAP)"
            subtitle="Alokasi stok material gudang, substitusi material alternatif, serta pengaturan Hold/Unhold Work Order"
            moduleName="Reservation"
        >
            <div className="flex flex-col gap-6">
                {/* 4 KPI Strip */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <KpiCard label="Total WO Disetujui" value={kpi.total} icon={ClipboardCheck} tone="sky" />
                    <KpiCard label="Belum Reservasi" value={kpi.belum} icon={Clock} tone="amber" />
                    <KpiCard label="Sudah Terreservasi" value={kpi.terreservasi} icon={PackageCheck} tone="emerald" />
                    <KpiCard label="Status Hold" value={kpi.hold} icon={PauseCircle} tone="rose" />
                </section>

                {/* Full-Width Paginated Summary Table */}
                <section className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5 bg-surface border border-outline-variant p-1 rounded-xl">
                            {(
                                [
                                    { id: 'ALL', label: 'Semua' },
                                    { id: 'BELUM', label: 'Belum Reservasi' },
                                    { id: 'TERRESERVASI', label: 'Terreservasi' },
                                    { id: 'HOLD', label: 'Hold' },
                                ] as const
                            ).map((t) => (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => setFilterTab(t.id)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                        filterTab === t.id ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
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
                                placeholder="Cari No. WO, pelanggan, vendor, No. RSV..."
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
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Paket</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Vendor</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Item Material</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">No. Reservasi</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Status</th>
                                    <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant">
                                {pager.paginatedItems.map((wo) => (
                                    <tr key={wo.id} className="hover:bg-surface-low/60">
                                        <td className="py-3 px-3 font-mono font-semibold text-primary whitespace-nowrap">
                                            {wo.no_work_order}
                                        </td>
                                        <td className="py-3 px-3 font-semibold text-on-surface whitespace-nowrap">
                                            {wo.customer_name}
                                        </td>
                                        <td className="py-3 px-3 whitespace-nowrap">
                                            <StatusBadge label={wo.category} />
                                        </td>
                                        <td className="py-3 px-3 text-on-surface-variant whitespace-nowrap">
                                            {wo.vendor}
                                        </td>
                                        <td className="py-3 px-3 font-mono text-on-surface whitespace-nowrap">
                                            {wo.materials.length} item
                                        </td>
                                        <td className="py-3 px-3 font-mono text-[11px] text-on-surface-variant whitespace-nowrap">
                                            {wo.reservation_number || wo.reservation_number_non_stock ? (
                                                <div className="flex flex-col">
                                                    {wo.reservation_number && <span className="text-on-surface">SAP: {wo.reservation_number}</span>}
                                                    {wo.reservation_number_non_stock && <span>Non-SAP: {wo.reservation_number_non_stock}</span>}
                                                </div>
                                            ) : (
                                                <span className="text-outline">-</span>
                                            )}
                                        </td>
                                        <td className="py-3 px-3 whitespace-nowrap">
                                            <StatusBadge label={wo.is_hold ? 'HOLD' : wo.reservation_status} dot />
                                        </td>
                                        <td className="py-3 px-3 text-right whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() => openDetailModal(wo)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-on-primary font-semibold hover:bg-primary-hover"
                                            >
                                                {getActionLabel(wo)}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {filteredWos.length === 0 && (
                                    <tr>
                                        <td colSpan={8} className="py-10 text-center text-on-surface-variant">
                                            Tidak ada Work Order berstatus disetujui yang cocok dengan filter ini.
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

            {/* Wide Detail Modal: Alokasi Reservasi Material */}
            {selected && (
                <div className="fixed inset-0 z-40 bg-on-surface/50 overflow-y-auto p-3 sm:p-5 flex items-start justify-center">
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-5xl my-4 shadow-xl overflow-hidden"
                    >
                        <header className="bg-primary text-on-primary px-6 py-4 flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <span className="font-mono text-xs text-on-primary/80">{selected.no_work_order}</span>
                                <h2 className="font-headline text-lg font-bold leading-snug">{selected.customer_name}</h2>
                                <p className="text-xs text-on-primary/80 mt-0.5">
                                    {selected.category} • {selected.vendor} • {selected.materials.length} item material
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                {canManageReservation &&
                                    (selected.is_hold ? (
                                        <button
                                            type="button"
                                            onClick={handleUnhold}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-on-primary text-primary text-xs font-semibold hover:bg-on-primary/90"
                                        >
                                            <PlayCircle className="w-4 h-4" />
                                            Unhold WO
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => setHoldModalOpen(true)}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-on-primary/15 text-on-primary text-xs font-semibold hover:bg-on-primary/25"
                                        >
                                            <PauseCircle className="w-4 h-4" />
                                            Hold WO
                                        </button>
                                    ))}
                                <button
                                    type="button"
                                    onClick={() => setActiveWoId(null)}
                                    aria-label="Tutup modal reservasi"
                                    className="p-1.5 rounded-lg text-on-primary/80 hover:text-on-primary hover:bg-on-primary/15"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </header>

                        <div className="p-6 flex flex-col gap-5">
                            {selected.is_hold && (
                                <div className="p-3.5 rounded-xl bg-status-alert-bg text-status-alert-text text-xs">
                                    <strong>WO Sedang Di-Hold:</strong> {selected.hold_reason || 'Alokasi stok dilepas sementara.'}
                                </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <label className="flex flex-col gap-1 text-xs font-medium text-on-surface-variant">
                                    Nomor Reservasi SAP (Gudang PLN)
                                    <input
                                        type="text"
                                        value={rsvSapNo}
                                        onChange={(e) => setRsvSapNo(e.target.value)}
                                        placeholder="mis. RSV-SAP-2026-001"
                                        className="px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono text-on-surface focus:border-primary focus:outline-none"
                                    />
                                </label>
                                <label className="flex flex-col gap-1 text-xs font-medium text-on-surface-variant">
                                    Nomor Reservasi Non-SAP / Pabrikan
                                    <input
                                        type="text"
                                        value={rsvNonSapNo}
                                        onChange={(e) => setRsvNonSapNo(e.target.value)}
                                        placeholder="mis. RSV-NONSAP-2026-001"
                                        className="px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono text-on-surface focus:border-primary focus:outline-none"
                                    />
                                </label>
                                <label className="flex flex-col gap-1 text-xs font-medium text-on-surface-variant">
                                    Catatan Reservasi (Opsional)
                                    <input
                                        type="text"
                                        value={rsvNotes}
                                        onChange={(e) => setRsvNotes(e.target.value)}
                                        placeholder="Prioritas / catatan gudang..."
                                        className="px-3 py-2 rounded-lg border border-outline-variant text-xs text-on-surface focus:border-primary focus:outline-none"
                                    />
                                </label>
                            </div>

                            <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-surface-low border-b border-outline-variant">
                                            <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Kode Material</th>
                                            <th className="py-2.5 px-3 font-semibold text-on-surface-variant">Nama Material</th>
                                            <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Satuan</th>
                                            <th className="py-2.5 px-3 text-right font-semibold text-on-surface-variant whitespace-nowrap">Reksis</th>
                                            <th className="py-2.5 px-3 text-right font-semibold text-on-surface-variant whitespace-nowrap">Stok Sisa</th>
                                            <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Jalur / Status</th>
                                            <th className="py-2.5 px-3 text-right font-semibold text-on-surface-variant whitespace-nowrap">Alokasi SAP</th>
                                            <th className="py-2.5 px-3 text-right font-semibold text-on-surface-variant whitespace-nowrap">Non-SAP</th>
                                            <th className="py-2.5 px-3 text-right font-semibold text-on-surface-variant whitespace-nowrap">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-outline-variant">
                                        {selected.materials.map((m) => {
                                            const stock = m.kode ? stocksByCode[m.kode] : undefined;
                                            return (
                                                <tr key={m.idx}>
                                                    <td className="py-2.5 px-3 font-mono font-semibold text-primary whitespace-nowrap">
                                                        {m.kode ?? '-'}
                                                    </td>
                                                    <td className="py-2.5 px-3">
                                                        <div className="font-semibold text-on-surface">{m.material}</div>
                                                        {m.is_substituted && (
                                                            <div className="mt-1">
                                                                <StatusBadge label={`Substitusi: ${m.original_material ?? '-'}`} tone="orange" />
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="py-2.5 px-3 font-mono text-on-surface-variant whitespace-nowrap">{m.unit}</td>
                                                    <td className="py-2.5 px-3 text-right font-mono whitespace-nowrap">{m.qty_reksis}</td>
                                                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-on-surface whitespace-nowrap">
                                                        {stock ? stock.qty_sisa : '-'}
                                                    </td>
                                                    <td className="py-2.5 px-3 whitespace-nowrap">
                                                        {stock ? (
                                                            <StatusBadge
                                                                label={stock.qty_sisa >= m.qty_reksis ? 'SAP Cukup' : stock.qty_sisa > 0 ? 'SAP Menipis' : 'SAP Kurang'}
                                                                tone={stock.qty_sisa >= m.qty_reksis ? 'emerald' : stock.qty_sisa > 0 ? 'amber' : 'rose'}
                                                                dot
                                                            />
                                                        ) : (
                                                            <StatusBadge label="Non-SAP" tone="orange" />
                                                        )}
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right">
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            disabled={!canManageReservation}
                                                            value={sapMap[m.idx] ?? m.qty_reserved_sap ?? m.qty_reksis}
                                                            onChange={(e) => setSapMap((p) => ({ ...p, [m.idx]: Number(e.target.value) }))}
                                                            className="w-20 px-2 py-1 rounded border border-outline-variant text-right font-mono disabled:bg-surface-low"
                                                        />
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right">
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            disabled={!canManageReservation}
                                                            value={nonSapMap[m.idx] ?? m.qty_reserved_non_sap ?? 0}
                                                            onChange={(e) => setNonSapMap((p) => ({ ...p, [m.idx]: Number(e.target.value) }))}
                                                            className="w-20 px-2 py-1 rounded border border-outline-variant text-right font-mono disabled:bg-surface-low"
                                                        />
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                                        {canManageReservation ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => openSubModal(m)}
                                                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-outline-variant text-[11px] font-semibold text-primary hover:bg-primary-container"
                                                            >
                                                                <ArrowLeftRight className="w-3 h-3" />
                                                                Substitusi
                                                            </button>
                                                        ) : (
                                                            <span className="text-on-surface-variant">-</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            <div className="flex justify-end gap-2 pt-1 border-t border-outline-variant">
                                <button
                                    type="button"
                                    onClick={() => setActiveWoId(null)}
                                    className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold text-on-surface-variant hover:bg-surface"
                                >
                                    Tutup
                                </button>
                                {canManageReservation && (
                                    <button
                                        type="button"
                                        onClick={handleReserve}
                                        disabled={Boolean(selected.is_hold)}
                                        className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-50"
                                    >
                                        <Save className="w-4 h-4" />
                                        Simpan Reservasi Material
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Hold WO */}
            {holdModalOpen && selected && (
                <div className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-4">
                    <div className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-md p-6 flex flex-col gap-4 shadow-xl">
                        <div className="flex items-center justify-between">
                            <h3 className="font-headline text-base font-semibold text-on-surface">Hold Reservasi WO</h3>
                            <button type="button" onClick={() => setHoldModalOpen(false)} className="text-on-surface-variant hover:text-on-surface">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <p className="text-xs text-on-surface-variant">
                            Alokasi stok untuk <strong className="text-on-surface">{selected.no_work_order}</strong> akan dilepas sementara agar dapat digunakan WO lain.
                        </p>
                        <textarea
                            rows={3}
                            value={holdReason}
                            onChange={(e) => setHoldReason(e.target.value)}
                            placeholder="Tuliskan alasan Hold (mis. Menunggu kesiapan lokasi pelanggan / izin ROW)..."
                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-xs focus:border-primary focus:outline-none"
                        />
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setHoldModalOpen(false)}
                                className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold text-on-surface"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmHold}
                                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                            >
                                Konfirmasi Hold
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Substitusi Material */}
            {subTarget && selected && (
                <div className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-4">
                    <div className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-lg p-6 flex flex-col gap-4 shadow-xl">
                        <div className="flex items-center justify-between">
                            <h3 className="font-headline text-base font-semibold text-on-surface">Substitusi Material</h3>
                            <button type="button" onClick={() => setSubTarget(null)} className="text-on-surface-variant hover:text-on-surface">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="p-3 rounded-lg bg-surface-low text-xs">
                            <p className="text-on-surface-variant">Material Asal:</p>
                            <p className="font-semibold text-on-surface">{subTarget.material}</p>
                            <p className="font-mono text-[11px] text-on-surface-variant">{subTarget.kode ?? '-'} • Qty Reksis: {subTarget.qty_reksis} {subTarget.unit}</p>
                        </div>
                        <label className="flex flex-col gap-1 text-xs font-medium text-on-surface-variant">
                            Pilih dari Stok Gudang (Opsional)
                            <select
                                value={subNewCode}
                                onChange={(e) => {
                                    const code = e.target.value;
                                    setSubNewCode(code);
                                    const found = stocksByCode[code];
                                    if (found) setSubNewMaterial(found.name);
                                }}
                                className="px-3 py-2 rounded-lg border border-outline-variant text-xs text-on-surface bg-surface-lowest"
                            >
                                <option value="">-- Pilih material pengganti dari gudang --</option>
                                {stockList.map((st) => (
                                    <option key={st.code} value={st.code}>
                                        [{st.code}] {st.name} (Sisa: {st.qty_sisa} {st.unit})
                                    </option>
                                ))}
                            </select>
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <label className="flex flex-col gap-1 text-xs font-medium text-on-surface-variant">
                                Kode Material Baru *
                                <input
                                    type="text"
                                    value={subNewCode}
                                    onChange={(e) => setSubNewCode(e.target.value)}
                                    placeholder="mis. MAT-ALT-01"
                                    className="px-3 py-2 rounded-lg border border-outline-variant text-xs font-mono text-on-surface"
                                />
                            </label>
                            <label className="flex flex-col gap-1 text-xs font-medium text-on-surface-variant">
                                Nama Material Baru *
                                <input
                                    type="text"
                                    value={subNewMaterial}
                                    onChange={(e) => setSubNewMaterial(e.target.value)}
                                    placeholder="Nama material pengganti"
                                    className="px-3 py-2 rounded-lg border border-outline-variant text-xs text-on-surface"
                                />
                            </label>
                        </div>
                        <label className="flex flex-col gap-1 text-xs font-medium text-on-surface-variant">
                            Alasan Substitusi *
                            <textarea
                                rows={2}
                                value={subReason}
                                onChange={(e) => setSubReason(e.target.value)}
                                placeholder="mis. Stok tipe standar kosong di gudang, dialihkan ke spesifikasi setara"
                                className="px-3 py-2 rounded-lg border border-outline-variant text-xs text-on-surface"
                            />
                        </label>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setSubTarget(null)}
                                className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold text-on-surface"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                disabled={!subNewCode.trim() || !subNewMaterial.trim() || !subReason.trim()}
                                onClick={handleConfirmSub}
                                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-50"
                            >
                                Simpan Substitusi
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}

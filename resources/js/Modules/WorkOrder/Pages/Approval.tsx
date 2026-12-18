import { Link, router, usePage } from '@inertiajs/react';
import { BadgeCheck, CheckCircle2, ClipboardCheck, FileText, PenTool, RotateCcw, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { OfficialWoRabDocument, type OfficialRabWoData } from '@/Modules/WorkOrder/Components/OfficialWoRabDocument';
import { SignaturePad } from '@/Modules/WorkOrder/Components/SignaturePad';
import { KpiCard } from '@/Shared/Components/KpiCard';
import { PaginationBar, usePagination } from '@/Shared/Components/PaginationBar';
import { StatusBadge } from '@/Shared/Components/StatusBadge';
import { AppLayout } from '@/Shared/Layouts/AppLayout';
import type { SharedPageProps } from '@/types';

interface ApprovalWo extends OfficialRabWoData {
    idpel?: string | null;
    status: string;
    approval_status: string;
    approved_at: string | null;
    approver_role?: string | null;
    catatan?: string | null;
    rejection_reason: string | null;
}

const DEFAULT_NOTE = '*) Mulai kegiatan disesuaikan dengan kesiapan sarana pendukung (Tiang Beton, Gardu Distribusi dll)';

const fmtRp = (v: number): string =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(v);

function computeRabSummary(wo: ApprovalWo) {
    const subtotalMat = wo.materials.reduce((sum, m) => sum + Number(m.qty_reksis ?? 0) * Number(m.harga_satuan ?? 0), 0);
    const subtotalJasa = wo.jasa_items.reduce((sum, j) => sum + Number(j.qty_target ?? 0) * Number(j.harga_satuan ?? 0), 0);
    const dpp = subtotalMat + subtotalJasa;
    const totalWithPpn = Math.round(dpp * 1.11);
    return { subtotalMat, subtotalJasa, totalWithPpn };
}

export default function WorkOrderApproval({ workOrders }: { workOrders: ApprovalWo[] }) {
    const { props } = usePage<SharedPageProps>();
    const canApproveWo = Boolean(props.auth.actions?.['wo.approve']);

    const [search, setSearch] = useState('');
    const [reviewWo, setReviewWo] = useState<ApprovalWo | null>(null);
    const [docWo, setDocWo] = useState<ApprovalWo | null>(null);
    const [signature, setSignature] = useState('');
    const [notes, setNotes] = useState(DEFAULT_NOTE);
    const [rejectReason, setRejectReason] = useState('');

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return workOrders;
        return workOrders.filter(
            (w) =>
                w.no_work_order.toLowerCase().includes(q) ||
                w.customer_name.toLowerCase().includes(q) ||
                w.vendor.toLowerCase().includes(q) ||
                (w.idpel ?? '').toLowerCase().includes(q)
        );
    }, [workOrders, search]);

    const pendingQueue = useMemo(
        () => filtered.filter((w) => (w.approval_status ?? 'PENDING') === 'PENDING'),
        [filtered]
    );

    const historyList = useMemo(
        () => filtered.filter((w) => w.approval_status === 'APPROVED' || w.approval_status === 'REJECTED'),
        [filtered]
    );

    const pendingPager = usePagination(pendingQueue, 10);
    const historyPager = usePagination(historyList, 10);

    const stats = useMemo(
        () => ({
            pending: workOrders.filter((w) => (w.approval_status ?? 'PENDING') === 'PENDING').length,
            approved: workOrders.filter((w) => w.approval_status === 'APPROVED').length,
            rejected: workOrders.filter((w) => w.approval_status === 'REJECTED').length,
        }),
        [workOrders]
    );

    const openReviewModal = (wo: ApprovalWo) => {
        setReviewWo(wo);
        setSignature('');
        setNotes(wo.catatan || DEFAULT_NOTE);
        setRejectReason('');
    };

    const handleApprove = () => {
        if (!reviewWo || !signature) return;
        router.post(
            `/persetujuan-wo/${reviewWo.id}/approve`,
            { signature, notes },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setReviewWo(null);
                    setSignature('');
                },
            }
        );
    };

    const handleReject = () => {
        if (!reviewWo || !rejectReason.trim()) return;
        router.post(
            `/persetujuan-wo/${reviewWo.id}/reject`,
            { reason: rejectReason.trim() },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setReviewWo(null);
                    setRejectReason('');
                },
            }
        );
    };

    const formatPaket = (cat: string): string => {
        if (cat === 'Paket 1') return 'Paket 1 (JTM)';
        if (cat === 'Paket 2') return 'Paket 2 (JTR)';
        return 'Tiang (Tiang Beton)';
    };

    return (
        <AppLayout
            title="Persetujuan Work Order (Approval Asman)"
            subtitle="Otorisasi resmi SPK konstruksi dengan tanda tangan digital dan validasi penanggung jawab sebelum vendor mengambil material di gudang"
            moduleName="WorkOrder"
            searchPlaceholder="Cari No. WO, pelanggan, IDPEL, vendor..."
            searchValue={search}
            onSearchChange={setSearch}
            headerActions={
                props.auth.permissions?.['wo'] ? (
                    <Link
                        href="/wo"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface-lowest border border-outline-variant text-sm font-semibold text-primary hover:bg-primary-container transition-colors"
                    >
                        <ClipboardCheck className="w-4 h-4" />
                        <span>Daftar Work Order</span>
                    </Link>
                ) : null
            }
        >
            <div className="flex flex-col gap-6">
                {/* 3 KPI Summary Cards */}
                <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <KpiCard
                        label="Menunggu Approval"
                        value={stats.pending}
                        hint="Memerlukan tanda tangan Asman Konstruksi"
                        icon={PenTool}
                        tone="amber"
                    />
                    <KpiCard
                        label="Telah Disetujui"
                        value={stats.approved}
                        hint="WO resmi terbit & siap ambil material"
                        icon={BadgeCheck}
                        tone="emerald"
                    />
                    <KpiCard
                        label="Dikembalikan / Revisi"
                        value={stats.rejected}
                        hint="Dikembalikan ke Admin WO untuk direvisi"
                        icon={RotateCcw}
                        tone="rose"
                    />
                </section>

                {/* Section 1: Antrean Persetujuan Asman Konstruksi */}
                <section className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                    <header className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="font-headline text-base font-semibold text-on-surface">
                                Antrean Persetujuan Asman Konstruksi
                            </h2>
                            <p className="text-xs text-on-surface-variant">
                                Pengajuan WO baru yang menunggu tanda tangan digital Asman
                            </p>
                        </div>
                        <StatusBadge label={`${pendingQueue.length} WO`} tone={pendingQueue.length > 0 ? 'amber' : 'slate'} />
                    </header>

                    <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-surface-low border-b border-outline-variant text-on-surface-variant uppercase tracking-wider text-[11px]">
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">No. Work Order</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Pelanggan &amp; IDPEL</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Paket</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Vendor Pelaksana</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Pengawas PLN</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Volume Material</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Status</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Dokumen</th>
                                    <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Aksi Keputusan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant">
                                {pendingQueue.length === 0 ? (
                                    <tr>
                                        <td colSpan={9} className="py-10 px-4 text-center">
                                            <p className="font-semibold text-sm text-on-surface">Tidak ada WO dalam antrean</p>
                                            <p className="text-xs text-on-surface-variant mt-1">
                                                Semua pengajuan Work Order telah diproses atau belum ada usulan baru
                                            </p>
                                        </td>
                                    </tr>
                                ) : (
                                    pendingPager.paginatedItems.map((wo) => {
                                        const totalMatVol = wo.materials.reduce((acc, m) => acc + Number(m.qty_reksis ?? 0), 0);
                                        return (
                                            <tr key={wo.id} className="hover:bg-surface-low/60 align-top">
                                                <td className="py-3 px-3 font-mono font-semibold text-primary whitespace-nowrap">
                                                    {wo.no_work_order}
                                                </td>
                                                <td className="py-3 px-3 whitespace-nowrap">
                                                    <div className="font-semibold text-on-surface">{wo.customer_name}</div>
                                                    <div className="font-mono text-[11px] text-on-surface-variant">
                                                        IDPEL: {wo.idpel || wo.daftung_id || '-'}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3 whitespace-nowrap">
                                                    <StatusBadge label={formatPaket(wo.category)} value={wo.category} />
                                                </td>
                                                <td className="py-3 px-3 whitespace-nowrap">
                                                    <div className="font-semibold text-on-surface">{wo.vendor}</div>
                                                    <div className="font-mono text-[11px] text-on-surface-variant">{wo.spk_number ?? '-'}</div>
                                                </td>
                                                <td className="py-3 px-3 whitespace-nowrap">
                                                    <div className="flex flex-col gap-1">
                                                        <div className="flex items-center gap-1.5">
                                                            <StatusBadge label="P1" tone="violet" className="px-1.5 py-0 text-[10px]" />
                                                            <span>{wo.supervisor1 ?? wo.supervisor}</span>
                                                        </div>
                                                        {wo.supervisor2 && (
                                                            <div className="flex items-center gap-1.5">
                                                                <StatusBadge label="P2" tone="teal" className="px-1.5 py-0 text-[10px]" />
                                                                <span className="text-on-surface-variant">{wo.supervisor2}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3 whitespace-nowrap">
                                                    <div className="font-mono font-semibold text-on-surface">{wo.materials.length} jenis material</div>
                                                    <div className="font-mono text-[11px] text-on-surface-variant">Total vol: {totalMatVol}</div>
                                                </td>
                                                <td className="py-3 px-3 whitespace-nowrap">
                                                    <StatusBadge label="Menunggu Approval" tone="amber" dot />
                                                </td>
                                                <td className="py-3 px-3 whitespace-nowrap">
                                                    <button
                                                        type="button"
                                                        onClick={() => setDocWo(wo)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface-low text-primary font-semibold hover:bg-primary-container"
                                                    >
                                                        <FileText className="w-3.5 h-3.5" />
                                                        Lihat Dokumen
                                                    </button>
                                                </td>
                                                <td className="py-3 px-3 text-right whitespace-nowrap">
                                                    {canApproveWo ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => openReviewModal(wo)}
                                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-on-primary font-semibold hover:bg-primary-hover"
                                                        >
                                                            <PenTool className="w-3.5 h-3.5" />
                                                            Review &amp; TTD
                                                        </button>
                                                    ) : (
                                                        <span className="text-on-surface-variant">-</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                    <PaginationBar
                        page={pendingPager.page}
                        pageSize={pendingPager.pageSize}
                        totalItems={pendingPager.totalItems}
                        totalPages={pendingPager.totalPages}
                        startIndex={pendingPager.startIndex}
                        endIndex={pendingPager.endIndex}
                        onPageChange={pendingPager.setPage}
                        onPageSizeChange={pendingPager.setPageSize}
                    />
                </section>

                {/* Section 2: Riwayat Keputusan Work Order */}
                <section className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                    <header className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="font-headline text-base font-semibold text-on-surface">
                                Riwayat Keputusan Work Order
                            </h2>
                            <p className="text-xs text-on-surface-variant">
                                Rekam jejak otorisasi Asman Konstruksi lengkap dengan tanda tangan digital &amp; catatan keputusan
                            </p>
                        </div>
                        <span className="text-xs font-semibold text-on-surface-variant">
                            Total: <strong className="font-mono text-primary">{historyList.length} WO</strong> diproses
                        </span>
                    </header>

                    <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-surface-low border-b border-outline-variant text-on-surface-variant uppercase tracking-wider text-[11px]">
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">No. Work Order</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Pelanggan</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Vendor</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Penanggung Jawab (Asman)</th>
                                    <th className="py-2.5 px-3 font-semibold text-center whitespace-nowrap">Tanda Tangan</th>
                                    <th className="py-2.5 px-3 font-semibold min-w-56">Catatan / Alasan</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Status Keputusan</th>
                                    <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Dokumen</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant">
                                {historyList.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-8 px-4 text-center text-on-surface-variant">
                                            Belum ada riwayat keputusan Work Order yang diproses.
                                        </td>
                                    </tr>
                                ) : (
                                    historyPager.paginatedItems.map((wo) => {
                                        const isApproved = wo.approval_status === 'APPROVED';
                                        return (
                                            <tr key={wo.id} className="hover:bg-surface-low/60 align-top">
                                                <td className="py-3 px-3 font-mono font-semibold text-primary whitespace-nowrap">
                                                    {wo.no_work_order}
                                                </td>
                                                <td className="py-3 px-3 font-semibold text-on-surface whitespace-nowrap">
                                                    {wo.customer_name}
                                                </td>
                                                <td className="py-3 px-3 text-on-surface whitespace-nowrap">{wo.vendor}</td>
                                                <td className="py-3 px-3 whitespace-nowrap">
                                                    <div className="font-bold uppercase text-on-surface">
                                                        {wo.approver_name || '-'}
                                                    </div>
                                                    <div className="text-[10px] font-semibold uppercase text-primary">
                                                        {wo.approver_role || 'ASMAN KONSTRUKSI'}
                                                    </div>
                                                    {wo.approved_at && (
                                                        <div className="font-mono text-[11px] text-on-surface-variant mt-0.5">
                                                            {wo.approved_at}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="py-3 px-3 text-center whitespace-nowrap">
                                                    {wo.approver_signature ? (
                                                        <img
                                                            src={wo.approver_signature}
                                                            alt={`TTD ${wo.approver_name ?? 'Asman'}`}
                                                            className="h-11 max-w-[110px] object-contain mx-auto rounded border border-outline-variant bg-white px-1.5 py-0.5"
                                                        />
                                                    ) : (
                                                        <span className="text-on-surface-variant italic">-</span>
                                                    )}
                                                </td>
                                                <td className="py-3 px-3 text-on-surface-variant">
                                                    {isApproved
                                                        ? (wo.catatan || DEFAULT_NOTE)
                                                        : (wo.rejection_reason || 'Dikembalikan untuk revisi')}
                                                </td>
                                                <td className="py-3 px-3 whitespace-nowrap">
                                                    <StatusBadge
                                                        label={isApproved ? 'Disetujui (Terbit)' : 'Dikembalikan / Revisi'}
                                                        tone={isApproved ? 'emerald' : 'rose'}
                                                        dot
                                                    />
                                                </td>
                                                <td className="py-3 px-3 text-right whitespace-nowrap">
                                                    <button
                                                        type="button"
                                                        onClick={() => setDocWo(wo)}
                                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-outline-variant bg-surface-low text-primary font-semibold hover:bg-primary-container"
                                                    >
                                                        <FileText className="w-3.5 h-3.5" />
                                                        Lihat Dokumen
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                    <PaginationBar
                        page={historyPager.page}
                        pageSize={historyPager.pageSize}
                        totalItems={historyPager.totalItems}
                        totalPages={historyPager.totalPages}
                        startIndex={historyPager.startIndex}
                        endIndex={historyPager.endIndex}
                        onPageChange={historyPager.setPage}
                        onPageSizeChange={historyPager.setPageSize}
                    />
                </section>
            </div>

            {/* Modal Review & TTD Digital Asman */}
            {reviewWo && (() => {
                const rab = computeRabSummary(reviewWo);
                return (
                <div className="fixed inset-0 z-40 bg-slate-900/55 flex items-start justify-center p-4 overflow-y-auto">
                    <div className="w-full max-w-2xl my-4 bg-surface-lowest border border-outline-variant rounded-2xl overflow-hidden shadow-2xl">
                        <header className="px-6 py-4 bg-primary text-on-primary flex items-center justify-between gap-3">
                            <div>
                                <p className="font-mono text-[11px] text-accent-soft">{reviewWo.no_work_order}</p>
                                <h2 className="font-headline text-base font-semibold">
                                    Otorisasi &amp; Tanda Tangan Asman — {reviewWo.customer_name}
                                </h2>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setDocWo(reviewWo)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-on-primary/15 text-on-primary text-xs font-semibold hover:bg-on-primary/25"
                                >
                                    <FileText className="w-3.5 h-3.5" />
                                    Lihat Dokumen RAB
                                </button>
                                <button type="button" onClick={() => setReviewWo(null)} className="p-1 text-on-primary/80 hover:text-on-primary">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </header>
                        <div className="p-6 flex flex-col gap-4">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <div className="p-3 rounded-xl bg-surface border border-outline-variant">
                                    <p className="text-[10px] font-bold uppercase text-outline">Subtotal Material ({reviewWo.materials.length})</p>
                                    <p className="font-mono text-sm font-bold text-on-surface mt-0.5 tabular-nums">{fmtRp(rab.subtotalMat)}</p>
                                </div>
                                <div className="p-3 rounded-xl bg-surface border border-outline-variant">
                                    <p className="text-[10px] font-bold uppercase text-outline">Subtotal Jasa ({reviewWo.jasa_items.length})</p>
                                    <p className="font-mono text-sm font-bold text-on-surface mt-0.5 tabular-nums">{fmtRp(rab.subtotalJasa)}</p>
                                </div>
                                <div className="p-3 rounded-xl bg-primary/10 border border-primary/25">
                                    <p className="text-[10px] font-bold uppercase text-primary">Total Nilai WO (+ PPN 11%)</p>
                                    <p className="font-mono text-sm font-bold text-primary mt-0.5 tabular-nums">{fmtRp(rab.totalWithPpn)}</p>
                                </div>
                            </div>

                            <div className="p-3.5 rounded-xl bg-surface border border-outline-variant text-xs grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <div><span className="text-on-surface-variant">Paket:</span> <strong>{formatPaket(reviewWo.category)}</strong></div>
                                <div><span className="text-on-surface-variant">Vendor:</span> <strong>{reviewWo.vendor}</strong></div>
                                <div><span className="text-on-surface-variant">Pengawas 1:</span> <strong>{reviewWo.supervisor1 ?? reviewWo.supervisor}</strong></div>
                            </div>

                            <SignaturePad label="Tanda Tangan Digital Asman Konstruksi" onChange={setSignature} />

                            <label className="flex flex-col gap-1 text-xs font-medium text-on-surface-variant">
                                Catatan Persetujuan
                                <textarea
                                    rows={2}
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-xs text-on-surface focus:border-primary focus:outline-none"
                                />
                            </label>

                            <button
                                type="button"
                                disabled={!signature}
                                onClick={handleApprove}
                                className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover disabled:opacity-50"
                            >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Setujui WO &amp; Terbitkan Resmi</span>
                            </button>

                            <div className="pt-4 border-t border-outline-variant flex flex-col sm:flex-row gap-2">
                                <input
                                    type="text"
                                    value={rejectReason}
                                    onChange={(e) => setRejectReason(e.target.value)}
                                    placeholder="Atau tuliskan alasan pengembalian / revisi WO..."
                                    className="flex-1 px-3 py-2 rounded-lg border border-outline-variant text-xs focus:border-primary focus:outline-none"
                                />
                                <button
                                    type="button"
                                    disabled={!rejectReason.trim()}
                                    onClick={handleReject}
                                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-surface-low border border-outline-variant text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    Kembalikan (Revisi)
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                );
            })()}

            {/* Modal Official PLN A4 WO/RAB Document */}
            {docWo && (
                <OfficialWoRabDocument
                    wo={docWo}
                    canManageWo={false}
                    editMode={false}
                    onToggleEdit={() => undefined}
                    matEdits={{}}
                    jasaEdits={{}}
                    onChangeMat={() => undefined}
                    onChangeJasa={() => undefined}
                    onSaveVolume={() => undefined}
                    onClose={() => setDocWo(null)}
                />
            )}
        </AppLayout>
    );
}

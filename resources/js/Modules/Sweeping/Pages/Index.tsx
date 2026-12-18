import { router, usePage } from '@inertiajs/react';
import { CheckCircle2, ClipboardList, Download, FileSpreadsheet, PenTool, Printer, RotateCcw, Search, ShieldCheck, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SignaturePad } from '@/Modules/WorkOrder/Components/SignaturePad';
import { KpiCard } from '@/Shared/Components/KpiCard';
import { PaginationBar, usePagination } from '@/Shared/Components/PaginationBar';
import { StatusBadge } from '@/Shared/Components/StatusBadge';
import { AppLayout } from '@/Shared/Layouts/AppLayout';
import type { SharedPageProps } from '@/types';

interface EligibleWo {
    id: string;
    no_work_order: string;
    customer_name: string;
    vendor: string;
    gi_number: string | null;
    eligibility: { tug9: boolean; gi: boolean; closeout: boolean; retur: boolean; ready: boolean };
}

interface SweepingRow {
    id: string;
    nomor_sweeping: string;
    nama_pekerjaan: string;
    no_spk: string;
    tanggal: string;
    pelaksana: string;
    status: string;
    rejection_reason: string | null;
    ttd_vendor_name?: string | null;
    ttd_vendor_signature?: string | null;
    ttd_pengawas_name?: string | null;
    ttd_pengawas_signature?: string | null;
    ttd_gudang_name?: string | null;
    ttd_gudang_signature?: string | null;
    ttd_asman_name?: string | null;
    ttd_asman_signature?: string | null;
    items: { id: string; kode: string | null; material: string; vol_pengambilan: number; vol_terpasang: number; vol_dikembalikan: number; no_tug9: string | null; no_tug10: string | null }[];
}

export default function SweepingIndex({
    workOrders,
    sweepings,
}: {
    workOrders: EligibleWo[];
    sweepings: SweepingRow[];
}) {
    const { props } = usePage<SharedPageProps>();
    const role = props.auth.user?.role ?? '';
    const isSuperAdmin = role === 'Super Admin';
    const canVerifyPengawas = Boolean(props.auth.actions?.['sweeping.verify_pengawas']);
    const canApproveGudang = Boolean(props.auth.actions?.['sweeping.approve_gudang']);

    const [tab, setTab] = useState<'create' | 'archive'>('create');
    const [selectedWoIds, setSelectedWoIds] = useState<string[]>([]);

    // Tab 1 filters
    const [vendorFilter, setVendorFilter] = useState('ALL');
    const [readyFilter, setReadyFilter] = useState<'ALL' | 'READY' | 'NOT_READY'>('ALL');
    const [searchWo, setSearchWo] = useState('');

    // Tab 2 filters
    const [statusFilter, setStatusFilter] = useState<'ALL' | 'DRAFT' | 'DIVERIFIKASI_PENGAWAS' | 'DISETUJUI_GUDANG'>('ALL');
    const [searchSwp, setSearchSwp] = useState('');

    // Modal TTD Create Sweeping (Vendor)
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [vendorSig, setVendorSig] = useState('');

    // Modal TTD Verifikasi Pengawas
    const [verifyTarget, setVerifyTarget] = useState<SweepingRow | null>(null);
    const [pengawasSig, setPengawasSig] = useState('');

    // Modal TTD Final Gudang + Asman
    const [approveTarget, setApproveTarget] = useState<SweepingRow | null>(null);
    const [gudangSig, setGudangSig] = useState('');
    const [asmanSig, setAsmanSig] = useState('');

    // Modal Revisi ke Draft
    const [draftTarget, setDraftTarget] = useState<SweepingRow | null>(null);
    const [draftReason, setDraftReason] = useState('');

    // Modal Pratinjau Cetak Resmi PLN
    const [printTarget, setPrintTarget] = useState<SweepingRow | null>(null);

    const vendors = useMemo(() => Array.from(new Set(workOrders.map((w) => w.vendor))).sort(), [workOrders]);

    const kpi = useMemo(() => {
        const readyCount = workOrders.filter((w) => w.eligibility.ready).length;
        const draftOrPending = sweepings.filter((s) => s.status !== 'DISETUJUI_GUDANG').length;
        const approvedCount = sweepings.filter((s) => s.status === 'DISETUJUI_GUDANG').length;
        return { totalWo: workOrders.length, readyCount, draftOrPending, approvedCount };
    }, [workOrders, sweepings]);

    const filteredWos = useMemo(() => {
        const q = searchWo.trim().toLowerCase();
        return workOrders.filter((wo) => {
            if (vendorFilter !== 'ALL' && wo.vendor !== vendorFilter) return false;
            if (readyFilter === 'READY' && !wo.eligibility.ready) return false;
            if (readyFilter === 'NOT_READY' && wo.eligibility.ready) return false;
            if (!q) return true;
            return (
                wo.no_work_order.toLowerCase().includes(q) ||
                wo.customer_name.toLowerCase().includes(q) ||
                wo.vendor.toLowerCase().includes(q)
            );
        });
    }, [workOrders, vendorFilter, readyFilter, searchWo]);

    const woPager = usePagination(filteredWos, 10);

    const filteredSweepings = useMemo(() => {
        const q = searchSwp.trim().toLowerCase();
        return sweepings.filter((s) => {
            if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
            if (!q) return true;
            return (
                s.nomor_sweeping.toLowerCase().includes(q) ||
                s.nama_pekerjaan.toLowerCase().includes(q) ||
                s.pelaksana.toLowerCase().includes(q) ||
                s.no_spk.toLowerCase().includes(q)
            );
        });
    }, [sweepings, statusFilter, searchSwp]);

    const toggleWo = (id: string) => {
        setSelectedWoIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const handleCreate = () => {
        if (selectedWoIds.length === 0) return;
        router.post(
            '/sweeping-material',
            { wo_ids: selectedWoIds, vendor_signature: vendorSig || null },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSelectedWoIds([]);
                    setVendorSig('');
                    setCreateModalOpen(false);
                    setTab('archive');
                },
            }
        );
    };

    const handleConfirmVerify = () => {
        if (!verifyTarget) return;
        router.post(
            `/sweeping-material/${verifyTarget.id}/verify-pengawas`,
            { signature: pengawasSig || null },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setVerifyTarget(null);
                    setPengawasSig('');
                },
            }
        );
    };

    const handleConfirmApprove = () => {
        if (!approveTarget) return;
        router.post(
            `/sweeping-material/${approveTarget.id}/approve-gudang`,
            { gudang_signature: gudangSig || null, asman_signature: asmanSig || null },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setApproveTarget(null);
                    setGudangSig('');
                    setAsmanSig('');
                },
            }
        );
    };

    const handleConfirmReturnDraft = () => {
        if (!draftTarget || !draftReason.trim()) return;
        router.post(
            `/sweeping-material/${draftTarget.id}/return-draft`,
            { reason: draftReason.trim() },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setDraftTarget(null);
                    setDraftReason('');
                },
            }
        );
    };

    return (
        <AppLayout
            title="Sweeping Material"
            subtitle="Rekonsiliasi pemakaian material akhir, pengesahan tanda tangan digital, dan cetak Berita Acara Sweeping"
            moduleName="Sweeping"
        >
            <div className="flex flex-col gap-6">
                {/* KPI Strip */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <KpiCard label="Total WO Approved" value={kpi.totalWo} icon={ClipboardList} tone="sky" />
                    <KpiCard label="WO Siap Sweeping" value={kpi.readyCount} icon={FileSpreadsheet} tone="cyan" />
                    <KpiCard label="Draft / Menunggu Sahkan" value={kpi.draftOrPending} icon={PenTool} tone="amber" />
                    <KpiCard label="Disetujui Final Gudang" value={kpi.approvedCount} icon={ShieldCheck} tone="emerald" />
                </section>

                <div className="flex items-center gap-1.5 bg-surface-lowest p-1.5 rounded-xl border border-outline-variant w-fit">
                    <button
                        type="button"
                        onClick={() => setTab('create')}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold ${
                            tab === 'create' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface-low'
                        }`}
                    >
                        1. Pilih Work Order ({workOrders.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('archive')}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold ${
                            tab === 'archive' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface-low'
                        }`}
                    >
                        2. Arsip &amp; Pengesahan ({sweepings.length})
                    </button>
                </div>

                {tab === 'create' && (
                    <div className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                        <header className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="font-headline text-lg font-semibold text-on-surface">
                                    Checklist Kelayakan Work Order (Multi-WO Vendor Sama)
                                </h2>
                                <p className="text-xs text-on-surface-variant">
                                    Centang 1 atau lebih WO dari vendor yang sama untuk dibuatkan dokumen Sweeping Material
                                </p>
                            </div>
                            <button
                                type="button"
                                disabled={selectedWoIds.length === 0}
                                onClick={() => setCreateModalOpen(true)}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-50"
                            >
                                <FileSpreadsheet className="w-4 h-4" />
                                Buat Dokumen Sweeping ({selectedWoIds.length} WO)
                            </button>
                        </header>

                        <div className="flex flex-wrap items-center gap-2">
                            {role !== 'Vendor' && (
                                <select
                                    value={vendorFilter}
                                    onChange={(e) => setVendorFilter(e.target.value)}
                                    className="px-3 py-1.5 rounded-lg border border-outline-variant text-xs bg-surface-lowest"
                                >
                                    <option value="ALL">Semua Vendor</option>
                                    {vendors.map((v) => (
                                        <option key={v} value={v}>{v}</option>
                                    ))}
                                </select>
                            )}
                            {(
                                [
                                    { id: 'ALL', label: 'Semua Status' },
                                    { id: 'READY', label: 'Siap Sweeping' },
                                    { id: 'NOT_READY', label: 'Belum Lengkap' },
                                ] as const
                            ).map((f) => (
                                <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setReadyFilter(f.id)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                                        readyFilter === f.id
                                            ? 'bg-primary-container border-primary text-primary'
                                            : 'border-outline-variant text-on-surface-variant'
                                    }`}
                                >
                                    {f.label}
                                </button>
                            ))}
                            <div className="relative ml-auto w-full sm:w-64">
                                <Search className="w-3.5 h-3.5 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={searchWo}
                                    onChange={(e) => setSearchWo(e.target.value)}
                                    placeholder="Cari No. WO, pelanggan..."
                                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-outline-variant text-xs"
                                />
                            </div>
                        </div>

                        <div className="overflow-x-auto border border-outline-variant rounded-lg">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="bg-surface-low border-b border-outline-variant">
                                        <th className="py-2.5 px-3 w-10">Pilih</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">No. WO</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">Pelanggan</th>
                                        {role !== 'Vendor' && (
                                            <th className="py-2.5 px-3 whitespace-nowrap">Vendor</th>
                                        )}
                                        <th className="py-2.5 px-3 whitespace-nowrap">TUG-9</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">No. GI</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">Closeout</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">TUG-10</th>
                                        <th className="py-2.5 px-3 whitespace-nowrap">Kelayakan</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-outline-variant">
                                    {woPager.paginatedItems.map((wo) => (
                                        <tr key={wo.id} className="hover:bg-surface-low/60">
                                            <td className="py-2.5 px-3">
                                                <input
                                                    type="checkbox"
                                                    disabled={!wo.eligibility.ready}
                                                    title={
                                                        wo.eligibility.ready
                                                            ? 'Siap dibuatkan dokumen Sweeping'
                                                            : 'Syarat belum lengkap (butuh TUG-9, Closeout Jasa, dan Retur TUG-10 selesai)'
                                                    }
                                                    checked={selectedWoIds.includes(wo.id)}
                                                    onChange={() => toggleWo(wo.id)}
                                                    className="rounded border-outline-variant text-primary disabled:opacity-40 disabled:cursor-not-allowed"
                                                />
                                            </td>
                                            <td className="py-2.5 px-3 font-mono font-semibold text-primary whitespace-nowrap">{wo.no_work_order}</td>
                                            <td className="py-2.5 px-3 font-semibold text-on-surface whitespace-nowrap">{wo.customer_name}</td>
                                            {role !== 'Vendor' && (
                                                <td className="py-2.5 px-3 text-on-surface-variant whitespace-nowrap">{wo.vendor}</td>
                                            )}
                                            <td className="py-2.5 px-3 whitespace-nowrap">
                                                <StatusBadge label={wo.eligibility.tug9 ? 'OK' : 'Belum'} />
                                            </td>
                                            <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                                {wo.gi_number ? <StatusBadge label={wo.gi_number} tone="emerald" /> : <StatusBadge label="Kosong" tone="amber" />}
                                            </td>
                                            <td className="py-2.5 px-3 whitespace-nowrap">
                                                <StatusBadge label={wo.eligibility.closeout ? 'Terkunci' : 'Belum'} tone={wo.eligibility.closeout ? 'indigo' : 'amber'} />
                                            </td>
                                            <td className="py-2.5 px-3 whitespace-nowrap">
                                                <StatusBadge label={wo.eligibility.retur ? 'OK' : 'Menunggu'} />
                                            </td>
                                            <td className="py-2.5 px-3 whitespace-nowrap">
                                                <StatusBadge label={wo.eligibility.ready ? 'SIAP' : 'BELUM'} dot />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <PaginationBar
                            page={woPager.page}
                            pageSize={woPager.pageSize}
                            totalItems={woPager.totalItems}
                            totalPages={woPager.totalPages}
                            startIndex={woPager.startIndex}
                            endIndex={woPager.endIndex}
                            onPageChange={woPager.setPage}
                            onPageSizeChange={woPager.setPageSize}
                        />
                    </div>
                )}

                {tab === 'archive' && (
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                                {(
                                    [
                                        { id: 'ALL', label: 'Semua Status' },
                                        { id: 'DRAFT', label: 'Draft' },
                                        { id: 'DIVERIFIKASI_PENGAWAS', label: 'Diverifikasi Pengawas' },
                                        { id: 'DISETUJUI_GUDANG', label: 'Final Lock Gudang' },
                                    ] as const
                                ).map((f) => (
                                    <button
                                        key={f.id}
                                        type="button"
                                        onClick={() => setStatusFilter(f.id)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                                            statusFilter === f.id
                                                ? 'bg-primary-container border-primary text-primary'
                                                : 'border-outline-variant text-on-surface-variant'
                                        }`}
                                    >
                                        {f.label}
                                    </button>
                                ))}
                            </div>
                            <div className="relative w-full sm:w-64">
                                <Search className="w-3.5 h-3.5 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={searchSwp}
                                    onChange={(e) => setSearchSwp(e.target.value)}
                                    placeholder="Cari nomor sweeping, SPK..."
                                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-outline-variant bg-surface-lowest text-xs"
                                />
                            </div>
                        </div>

                        {filteredSweepings.map((swp) => (
                            <article key={swp.id} className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                                <header className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant pb-4">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-mono text-xs font-semibold text-primary">{swp.nomor_sweeping}</span>
                                            <StatusBadge label={swp.status} dot />
                                        </div>
                                        <h2 className="font-headline text-lg font-semibold text-on-surface mt-1">{swp.nama_pekerjaan}</h2>
                                        <p className="text-xs text-on-surface-variant">
                                            {swp.pelaksana} • SPK {swp.no_spk} • {swp.tanggal}
                                        </p>
                                        {swp.rejection_reason && (
                                            <p className="mt-1.5 text-xs text-status-alert-text font-medium">
                                                Catatan Revisi: {swp.rejection_reason}
                                            </p>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setPrintTarget(swp)}
                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold hover:bg-surface-low"
                                        >
                                            <Printer className="w-3.5 h-3.5 text-primary" />
                                            Pratinjau Cetak PLN
                                        </button>
                                        <a
                                            href={`/sweeping-material/${swp.id}/export`}
                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold text-primary hover:bg-surface-low"
                                        >
                                            <Download className="w-3.5 h-3.5" />
                                            Ekspor CSV
                                        </a>

                                        {swp.status === 'DRAFT' && canVerifyPengawas && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setVerifyTarget(swp);
                                                    setPengawasSig('');
                                                }}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                                            >
                                                <PenTool className="w-3.5 h-3.5" />
                                                Verifikasi &amp; TTD Pengawas
                                            </button>
                                        )}

                                        {swp.status === 'DIVERIFIKASI_PENGAWAS' && canApproveGudang && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setDraftTarget(swp);
                                                        setDraftReason('');
                                                    }}
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold hover:bg-surface-low"
                                                >
                                                    <RotateCcw className="w-3.5 h-3.5" />
                                                    Revisi ke Draft
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setApproveTarget(swp);
                                                        setGudangSig('');
                                                        setAsmanSig('');
                                                    }}
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                                                >
                                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                                    Sahkan Final &amp; TTD Gudang/Asman
                                                </button>
                                            </>
                                        )}

                                        {isSuperAdmin && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (window.confirm(`Hapus dokumen Sweeping ${swp.nomor_sweeping}?`)) {
                                                        router.delete(`/sweeping-material/${swp.id}`, { preserveScroll: true });
                                                    }
                                                }}
                                                aria-label={`Hapus Sweeping ${swp.nomor_sweeping}`}
                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold text-rose-700 hover:bg-rose-50"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                                Hapus
                                            </button>
                                        )}
                                    </div>
                                </header>

                                <div className="overflow-x-auto border border-outline-variant rounded-lg">
                                    <table className="w-full text-left text-xs">
                                        <thead>
                                            <tr className="bg-surface-low border-b border-outline-variant">
                                                <th className="py-2 px-3 whitespace-nowrap">Kode</th>
                                                <th className="py-2 px-3">Nama Material</th>
                                                <th className="py-2 px-3 text-right whitespace-nowrap">Ambil (TUG-9)</th>
                                                <th className="py-2 px-3 text-right whitespace-nowrap">Terpasang</th>
                                                <th className="py-2 px-3 text-right whitespace-nowrap">Retur (TUG-10)</th>
                                                <th className="py-2 px-3 whitespace-nowrap">No. GI</th>
                                                <th className="py-2 px-3 whitespace-nowrap">No. TUG-10</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-outline-variant">
                                            {swp.items.map((it) => (
                                                <tr key={it.id}>
                                                    <td className="py-2 px-3 font-mono text-on-surface-variant whitespace-nowrap">{it.kode ?? '-'}</td>
                                                    <td className="py-2 px-3 font-medium text-on-surface">{it.material}</td>
                                                    <td className="py-2 px-3 text-right font-mono">{it.vol_pengambilan}</td>
                                                    <td className="py-2 px-3 text-right font-mono">{it.vol_terpasang}</td>
                                                    <td className="py-2 px-3 text-right font-mono">{it.vol_dikembalikan}</td>
                                                    <td className="py-2 px-3 font-mono text-primary whitespace-nowrap">{it.no_tug9 ?? '-'}</td>
                                                    <td className="py-2 px-3 font-mono text-on-surface-variant whitespace-nowrap">{it.no_tug10 ?? '-'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </article>
                        ))}
                        {filteredSweepings.length === 0 && (
                            <div className="bg-surface-lowest border border-outline-variant rounded-xl p-8 text-center text-sm text-on-surface-variant">
                                Belum ada arsip dokumen Sweeping Material pada filter ini.
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Modal Buat Sweeping + TTD Vendor */}
            {createModalOpen && (
                <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-4">
                    <div className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-lg p-6 flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-headline text-base font-semibold text-on-surface">
                                Buat Dokumen Sweeping ({selectedWoIds.length} WO)
                            </h3>
                            <button type="button" onClick={() => setCreateModalOpen(false)} className="text-on-surface-variant">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <SignaturePad label="Tanda Tangan Digital Vendor / Pembuat (Opsional)" onChange={setVendorSig} />
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setCreateModalOpen(false)} className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold">
                                Batal
                            </button>
                            <button type="button" onClick={handleCreate} className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover">
                                Simpan Dokumen Sweeping
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Verifikasi Pengawas + TTD */}
            {verifyTarget && (
                <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-4">
                    <div className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-lg p-6 flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-headline text-base font-semibold text-on-surface">
                                Verifikasi Pengawas — {verifyTarget.nomor_sweeping}
                            </h3>
                            <button type="button" onClick={() => setVerifyTarget(null)} className="text-on-surface-variant">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <SignaturePad label="Tanda Tangan Digital Pengawas Lapangan" onChange={setPengawasSig} />
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setVerifyTarget(null)} className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold">
                                Batal
                            </button>
                            <button type="button" onClick={handleConfirmVerify} className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover">
                                Sahkan Verifikasi Pengawas
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Pengesahan Final Gudang + Asman */}
            {approveTarget && (
                <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-4">
                    <div className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-xl p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between">
                            <h3 className="font-headline text-base font-semibold text-on-surface">
                                Pengesahan Final &amp; Final Lock — {approveTarget.nomor_sweeping}
                            </h3>
                            <button type="button" onClick={() => setApproveTarget(null)} className="text-on-surface-variant">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <SignaturePad label="Tanda Tangan Digital Admin Gudang" onChange={setGudangSig} />
                        <SignaturePad label="Tanda Tangan Digital Asman Konstruksi" onChange={setAsmanSig} />
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setApproveTarget(null)} className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold">
                                Batal
                            </button>
                            <button type="button" onClick={handleConfirmApprove} className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover">
                                Sahkan Final Gudang (Lock)
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Revisi ke Draft */}
            {draftTarget && (
                <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-4">
                    <div className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-md p-6 flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-headline text-base font-semibold text-on-surface">Kembalikan ke DRAFT</h3>
                            <button type="button" onClick={() => setDraftTarget(null)} className="text-on-surface-variant">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <textarea
                            rows={3}
                            value={draftReason}
                            onChange={(e) => setDraftReason(e.target.value)}
                            placeholder="Tuliskan catatan revisi untuk Pengawas / Vendor..."
                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-xs"
                        />
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setDraftTarget(null)} className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold">
                                Batal
                            </button>
                            <button
                                type="button"
                                disabled={!draftReason.trim()}
                                onClick={handleConfirmReturnDraft}
                                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold disabled:opacity-50"
                            >
                                Kembalikan ke Draft
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Pratinjau Cetak Format Resmi PLN */}
            {printTarget && (
                <div className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-4">
                    <div className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-3xl p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
                            <div>
                                <p className="text-[11px] font-mono text-primary font-semibold">PT PLN (PERSERO) UP3 BANTEN SELATAN</p>
                                <h3 className="font-headline text-base font-bold text-on-surface">
                                    BERITA ACARA SWEEPING / REKONSILIASI MATERIAL
                                </h3>
                            </div>
                            <button type="button" onClick={() => setPrintTarget(null)} className="text-on-surface-variant">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs bg-surface-low p-3 rounded-lg">
                            <div><span className="text-on-surface-variant">No. Sweeping:</span> <strong className="font-mono">{printTarget.nomor_sweeping}</strong></div>
                            <div><span className="text-on-surface-variant">Tanggal:</span> <strong>{printTarget.tanggal}</strong></div>
                            <div><span className="text-on-surface-variant">Pelaksana:</span> <strong>{printTarget.pelaksana}</strong></div>
                            <div><span className="text-on-surface-variant">No. SPK:</span> <strong className="font-mono">{printTarget.no_spk}</strong></div>
                        </div>
                        <table className="w-full text-left border border-outline-variant text-xs">
                            <thead>
                                <tr className="bg-surface-low border-b border-outline-variant">
                                    <th className="py-2 px-3">Material</th>
                                    <th className="py-2 px-3 text-right">TUG-9</th>
                                    <th className="py-2 px-3 text-right">Terpasang</th>
                                    <th className="py-2 px-3 text-right">TUG-10</th>
                                    <th className="py-2 px-3">No. GI</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant">
                                {printTarget.items.map((it) => (
                                    <tr key={it.id}>
                                        <td className="py-2 px-3">{it.material}</td>
                                        <td className="py-2 px-3 text-right font-mono">{it.vol_pengambilan}</td>
                                        <td className="py-2 px-3 text-right font-mono">{it.vol_terpasang}</td>
                                        <td className="py-2 px-3 text-right font-mono">{it.vol_dikembalikan}</td>
                                        <td className="py-2 px-3 font-mono">{it.no_tug9 ?? '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-center text-[11px]">
                            {[
                                { role: 'Vendor Pelaksana', name: printTarget.ttd_vendor_name, sig: printTarget.ttd_vendor_signature },
                                { role: 'Pengawas Lapangan', name: printTarget.ttd_pengawas_name, sig: printTarget.ttd_pengawas_signature },
                                { role: 'Admin Gudang', name: printTarget.ttd_gudang_name, sig: printTarget.ttd_gudang_signature },
                                { role: 'Asman Konstruksi', name: printTarget.ttd_asman_name, sig: printTarget.ttd_asman_signature },
                            ].map((p) => (
                                <div key={p.role} className="border border-outline-variant rounded-lg p-2.5 flex flex-col items-center gap-1.5">
                                    <span className="font-semibold text-on-surface-variant">{p.role}</span>
                                    <div className="h-14 flex items-center justify-center">
                                        {p.sig ? <img src={p.sig} alt={p.role} className="max-h-12 object-contain" /> : <span className="text-outline italic">Belum TTD</span>}
                                    </div>
                                    <span className="font-semibold text-on-surface">{p.name || '....................'}</span>
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setPrintTarget(null)} className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold">
                                Tutup
                            </button>
                            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover">
                                <Printer className="w-3.5 h-3.5" />
                                Cetak Dokumen Resmi
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}

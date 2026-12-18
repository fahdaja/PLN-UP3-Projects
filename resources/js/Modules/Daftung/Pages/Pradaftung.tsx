import { Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    CheckCircle2,
    ClipboardList,
    Clock,
    FileCheck2,
    RotateCcw,
    ShieldCheck,
    X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { KpiCard } from '@/Shared/Components/KpiCard';
import { AppLayout } from '@/Shared/Layouts/AppLayout';
import { PaginationBar, usePagination } from '@/Shared/Components/PaginationBar';
import { StatusBadge } from '@/Shared/Components/StatusBadge';
import type { SharedPageProps } from '@/types';

interface QueueSurvey {
    id: string;
    customer_name: string;
    original_customer_name: string | null;
    is_name_changed: boolean | null;
    idpel: string | null;
    job_type: string;
    status: string;
    created_at_label: string | null;
    location: string;
    ulp: string | null;
    daya_lama: string | null;
    tarif_lama: string | null;
    daya_baru: string | null;
    tarif_baru: string | null;
    daya: string | null;
    tarif: string | null;
    payment_status: 'Sudah Bayar' | 'Belum Bayar' | null;
    payment_date: string | null;
    nidi: boolean | null;
    slo: boolean | null;
    revisi_reason: string | null;
    woCount: number;
    woApproved: boolean;
    rabGrandTotal: number;
}

const fmtRp = (v: number): string =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(v);

export default function PradaftungIndex({
    queue,
    canVerifyAp2t,
}: {
    queue: QueueSurvey[];
    canVerifyAp2t: boolean;
}) {
    const { props } = usePage<SharedPageProps>();
    const permissions = props.auth.permissions ?? {};
    const [search, setSearch] = useState('');

    // Verify AP2T Modal state
    const [verifying, setVerifying] = useState<QueueSurvey | null>(null);
    const [idpelVal, setIdpelVal] = useState('');
    const [isNameChanged, setIsNameChanged] = useState(false);
    const [newCustomerName, setNewCustomerName] = useState('');
    const [dayaBaruVal, setDayaBaruVal] = useState('');
    const [alamatVal, setAlamatVal] = useState('');
    const [paymentStatus, setPaymentStatus] = useState<'Sudah Bayar' | 'Belum Bayar'>('Sudah Bayar');
    const [paymentDate, setPaymentDate] = useState('');
    const [nidiVal, setNidiVal] = useState(true);
    const [sloVal, setSloVal] = useState(true);

    // Revision Modal state
    const [revising, setRevising] = useState<QueueSurvey | null>(null);
    const [revisionReason, setRevisionReason] = useState('');

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return queue.filter(
            (s) =>
                !q ||
                s.id.toLowerCase().includes(q) ||
                s.customer_name.toLowerCase().includes(q) ||
                (s.idpel ?? '').toLowerCase().includes(q) ||
                s.location.toLowerCase().includes(q)
        );
    }, [queue, search]);

    const pager = usePagination(filtered, 10);

    const stats = useMemo(() => {
        const paid = queue.filter((s) => s.payment_status === 'Sudah Bayar').length;
        const woIssued = queue.filter((s) => s.woCount > 0).length;
        return {
            total: queue.length,
            paid,
            unpaid: queue.length - paid,
            woIssued,
        };
    }, [queue]);

    const openVerifyModal = (s: QueueSurvey) => {
        setVerifying(s);
        setIdpelVal(s.idpel ?? '');
        setIsNameChanged(Boolean(s.is_name_changed));
        setNewCustomerName(s.is_name_changed ? s.customer_name : '');
        setDayaBaruVal(s.daya_baru ?? s.daya ?? '');
        setAlamatVal(s.location ?? '');
        setPaymentStatus(s.payment_status ?? 'Sudah Bayar');
        setPaymentDate(s.payment_date ?? new Date().toISOString().slice(0, 10));
        setNidiVal(s.nidi !== null ? Boolean(s.nidi) : true);
        setSloVal(s.slo !== null ? Boolean(s.slo) : true);
    };

    const handleConfirmVerify = (e: FormEvent) => {
        e.preventDefault();
        if (!verifying) return;
        router.post(
            `/pradaftung/${verifying.id}/verify`,
            {
                idpel: idpelVal,
                is_name_changed: isNameChanged,
                new_customer_name: isNameChanged ? newCustomerName : '',
                daya_baru: isNameChanged ? dayaBaruVal : '',
                location: isNameChanged ? alamatVal : '',
                payment_status: paymentStatus,
                payment_date: paymentStatus === 'Sudah Bayar' ? paymentDate : null,
                nidi: nidiVal,
                slo: sloVal,
            },
            {
                preserveScroll: true,
                onSuccess: () => setVerifying(null),
            }
        );
    };

    const handleConfirmRevision = (e: FormEvent) => {
        e.preventDefault();
        if (!revising || !revisionReason.trim()) return;
        router.post(
            `/pradaftung/${revising.id}/reject`,
            { reason: revisionReason },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRevising(null);
                    setRevisionReason('');
                },
            }
        );
    };

    return (
        <AppLayout
            title="Potensi Daftung (Verifikasi AP2T)"
            subtitle="Verifikasi status pembayaran AP2T, NIDI/SLO, dan kesiapan pelanggan masuk Daftar Tunggu"
            moduleName="Daftung"
            searchPlaceholder="Cari ID survey, pelanggan, IDPEL, lokasi..."
            searchValue={search}
            onSearchChange={setSearch}
            headerActions={
                permissions['survey'] || permissions['wo'] ? (
                    <div className="flex items-center gap-2">
                        {permissions['survey'] && (
                            <Link
                                href="/survey"
                                className="px-3.5 py-2 rounded-lg bg-surface-lowest border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-low"
                            >
                                ← Menu Survey
                            </Link>
                        )}
                        {permissions['wo'] && (
                            <Link
                                href="/wo"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                            >
                                <span>Buka Work Order</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                        )}
                    </div>
                ) : null
            }
        >
            <div className="flex flex-col gap-6">
                {/* Summary KPI Strip */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <KpiCard label="Total Antrean Survey" value={stats.total} icon={ClipboardList} tone="sky" />
                    <KpiCard label="Sudah Bayar (Siap WO)" value={stats.paid} icon={CheckCircle2} tone="emerald" />
                    <KpiCard label="Belum Bayar / Menunggu" value={stats.unpaid} icon={Clock} tone="amber" />
                    <KpiCard label="WO Sudah Terbit" value={stats.woIssued} icon={FileCheck2} tone="violet" />
                </section>

                {/* AP2T Verification Table */}
                <section className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                    <header className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-primary" />
                            <h2 className="font-headline text-base font-semibold text-on-surface">
                                Tabel Verifikasi AP2T &amp; Penerbitan WO ({filtered.length})
                            </h2>
                        </div>
                        <span className="text-xs text-on-surface-variant">
                            Pelanggan berstatus <strong>Sudah Bayar</strong> otomatis masuk Daftar Tunggu &amp; siap <strong>Apply WO</strong>.
                        </span>
                    </header>

                    <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-surface-low border-b border-outline-variant text-on-surface-variant">
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">ID Survey</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Pelanggan</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">IDPEL</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Jenis</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Daya Baru</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Tarif</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">ULP</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Status Bayar</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Tgl Bayar</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">NIDI</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">SLO</th>
                                    <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Estimasi RAB</th>
                                    <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant">
                                {pager.paginatedItems.map((s) => {
                                    const isPaid = s.payment_status === 'Sudah Bayar';
                                    const hasWo = s.woCount > 0;

                                    return (
                                        <tr key={s.id} className="hover:bg-surface-low/60">
                                            <td className="py-2.5 px-3 font-mono font-semibold text-primary whitespace-nowrap">{s.id}</td>
                                            <td className="py-2.5 px-3 whitespace-nowrap">
                                                <div className="font-semibold text-on-surface">{s.customer_name}</div>
                                                {s.is_name_changed && s.original_customer_name && (
                                                    <div className="text-[10px] text-amber-700">
                                                        Semula: {s.original_customer_name}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-2.5 px-3 font-mono text-on-surface-variant whitespace-nowrap">{s.idpel || '-'}</td>
                                            <td className="py-2.5 px-3 whitespace-nowrap">
                                                <StatusBadge label={s.job_type} />
                                            </td>
                                            <td className="py-2.5 px-3 whitespace-nowrap">
                                                <StatusBadge label={s.daya_baru ?? s.daya ?? '-'} tone="cyan" />
                                            </td>
                                            <td className="py-2.5 px-3 font-mono font-semibold text-on-surface whitespace-nowrap">
                                                {s.tarif_baru ?? s.tarif ?? '-'}
                                            </td>
                                            <td className="py-2.5 px-3 text-on-surface-variant whitespace-nowrap">{s.ulp ?? '-'}</td>
                                            <td className="py-2.5 px-3 whitespace-nowrap">
                                                <StatusBadge
                                                    label={isPaid ? 'Sudah Bayar' : (s.payment_status ?? s.status)}
                                                    dot
                                                />
                                            </td>
                                            <td className="py-2.5 px-3 font-mono text-on-surface-variant whitespace-nowrap">
                                                {isPaid ? (s.payment_date ?? '-') : '-'}
                                            </td>
                                            <td className="py-2.5 px-3 whitespace-nowrap">
                                                <StatusBadge label={s.nidi ? 'Ada' : 'Belum'} tone={s.nidi ? 'emerald' : 'slate'} />
                                            </td>
                                            <td className="py-2.5 px-3 whitespace-nowrap">
                                                <StatusBadge label={s.slo ? 'Ada' : 'Belum'} tone={s.slo ? 'emerald' : 'slate'} />
                                            </td>
                                            <td className="py-2.5 px-3 text-right font-mono font-semibold text-on-surface whitespace-nowrap">
                                                {fmtRp(s.rabGrandTotal)}
                                            </td>
                                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-1.5">
                                                    {hasWo ? (
                                                        permissions['wo'] ? (
                                                            <Link
                                                                href="/wo"
                                                                className="px-3 py-1.5 rounded-lg bg-primary-container text-primary font-semibold hover:bg-secondary-container"
                                                            >
                                                                Lihat WO ({s.woCount})
                                                            </Link>
                                                        ) : (
                                                            <StatusBadge label={`WO Terbit (${s.woCount})`} tone="emerald" />
                                                        )
                                                    ) : isPaid ? (
                                                        <>
                                                            {permissions['wo'] && (
                                                                <Link
                                                                    href="/wo"
                                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-on-primary font-semibold hover:bg-primary-hover"
                                                                >
                                                                    Apply WO
                                                                    <ArrowRight className="w-3 h-3" />
                                                                </Link>
                                                            )}
                                                            {canVerifyAp2t && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openVerifyModal(s)}
                                                                    className="px-2.5 py-1.5 rounded-lg border border-outline-variant hover:bg-surface-low font-semibold"
                                                                >
                                                                    Edit AP2T
                                                                </button>
                                                            )}
                                                        </>
                                                    ) : canVerifyAp2t ? (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => openVerifyModal(s)}
                                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-on-primary font-semibold hover:bg-primary-hover"
                                                            >
                                                                <ShieldCheck className="w-3.5 h-3.5" />
                                                                Verifikasi AP2T
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setRevising(s);
                                                                    setRevisionReason(s.revisi_reason ?? '');
                                                                }}
                                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant hover:bg-surface-low font-semibold"
                                                            >
                                                                <RotateCcw className="w-3.5 h-3.5" />
                                                                Revisi
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <span className="text-[11px] text-outline">Menunggu Admin Daftung</span>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {filtered.length === 0 && (
                                    <tr>
                                        <td colSpan={8} className="py-8 text-center text-sm text-on-surface-variant">
                                            Tidak ada data potensi daftung yang cocok.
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

            {/* Modal Verifikasi AP2T */}
            {verifying && (
                <div className="fixed inset-0 z-50 bg-on-surface/45 flex items-center justify-center p-4">
                    <div className="w-full max-w-lg bg-surface-lowest border border-outline-variant rounded-2xl overflow-hidden shadow-xl">
                        <header className="px-6 py-4 bg-primary text-on-primary flex items-center justify-between">
                            <div>
                                <p className="font-mono text-[11px] text-accent-soft">{verifying.id}</p>
                                <h2 className="font-headline text-base font-semibold">
                                    Verifikasi Pembayaran &amp; Data AP2T
                                </h2>
                            </div>
                            <button type="button" onClick={() => setVerifying(null)} className="p-1 hover:opacity-80">
                                <X className="w-5 h-5" />
                            </button>
                        </header>

                        <form onSubmit={handleConfirmVerify} className="p-6 flex flex-col gap-4 text-xs">
                            <div className="p-3.5 rounded-xl bg-surface border border-outline-variant flex flex-col gap-1">
                                <span className="text-[11px] text-on-surface-variant">Data Survey Awal</span>
                                <span className="font-semibold text-sm text-on-surface">{verifying.customer_name}</span>
                                <span className="text-on-surface-variant">
                                    {verifying.daya_baru ?? verifying.daya ?? '-'} • {verifying.location}
                                </span>
                            </div>

                            <div>
                                <label className="block font-semibold text-on-surface mb-1">Nomor IDPEL AP2T</label>
                                <input
                                    type="text"
                                    value={idpelVal}
                                    onChange={(e) => setIdpelVal(e.target.value)}
                                    placeholder="53211..."
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant font-mono text-xs focus:border-primary focus:outline-none"
                                />
                            </div>

                            <label className="inline-flex items-center gap-2 font-semibold text-primary cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={isNameChanged}
                                    onChange={(e) => setIsNameChanged(e.target.checked)}
                                    className="rounded border-outline-variant text-primary"
                                />
                                Ada perubahan Nama / Daya / Alamat pada AP2T
                            </label>

                            {isNameChanged && (
                                <div className="p-3.5 rounded-xl bg-primary-container/50 border border-primary/25 flex flex-col gap-2.5">
                                    <input
                                        type="text"
                                        value={newCustomerName}
                                        onChange={(e) => setNewCustomerName(e.target.value)}
                                        placeholder="Nama Pelanggan Baru (sesuai AP2T)"
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs"
                                    />
                                    <input
                                        type="text"
                                        value={dayaBaruVal}
                                        onChange={(e) => setDayaBaruVal(e.target.value)}
                                        placeholder="Daya Baru (mis. 197.000 VA)"
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs"
                                    />
                                    <input
                                        type="text"
                                        value={alamatVal}
                                        onChange={(e) => setAlamatVal(e.target.value)}
                                        placeholder="Alamat Baru (sesuai AP2T)"
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs"
                                    />
                                </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block font-semibold text-on-surface mb-1">Status Pembayaran AP2T</label>
                                    <select
                                        value={paymentStatus}
                                        onChange={(e) => setPaymentStatus(e.target.value as 'Sudah Bayar' | 'Belum Bayar')}
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant text-xs"
                                    >
                                        <option value="Sudah Bayar">Sudah Bayar</option>
                                        <option value="Belum Bayar">Belum Bayar</option>
                                    </select>
                                </div>
                                {paymentStatus === 'Sudah Bayar' && (
                                    <div>
                                        <label className="block font-semibold text-on-surface mb-1">Tanggal Bayar *</label>
                                        <input
                                            type="date"
                                            required
                                            value={paymentDate}
                                            onChange={(e) => setPaymentDate(e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-xs"
                                        />
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center gap-6 pt-1">
                                <label className="inline-flex items-center gap-2 font-semibold text-on-surface cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={nidiVal}
                                        onChange={(e) => setNidiVal(e.target.checked)}
                                        className="rounded border-outline-variant text-primary"
                                    />
                                    NIDI Lengkap
                                </label>
                                <label className="inline-flex items-center gap-2 font-semibold text-on-surface cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={sloVal}
                                        onChange={(e) => setSloVal(e.target.checked)}
                                        className="rounded border-outline-variant text-primary"
                                    />
                                    SLO Lengkap
                                </label>
                            </div>

                            <div className="flex justify-end gap-2 pt-3 border-t border-outline-variant">
                                <button
                                    type="button"
                                    onClick={() => setVerifying(null)}
                                    className="px-4 py-2 rounded-lg border border-outline-variant font-semibold"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    className="px-5 py-2 rounded-lg bg-primary text-on-primary font-semibold hover:bg-primary-hover"
                                >
                                    Simpan Verifikasi AP2T
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Kembalikan ke Survey (Perlu Revisi) */}
            {revising && (
                <div className="fixed inset-0 z-50 bg-on-surface/45 flex items-center justify-center p-4">
                    <div className="w-full max-w-md bg-surface-lowest border border-outline-variant rounded-2xl overflow-hidden shadow-xl">
                        <header className="px-6 py-4 bg-primary text-on-primary flex items-center justify-between">
                            <h2 className="font-headline text-base font-semibold">
                                Kembalikan Survey ke Perlu Revisi
                            </h2>
                            <button type="button" onClick={() => setRevising(null)} className="p-1 hover:opacity-80">
                                <X className="w-5 h-5" />
                            </button>
                        </header>
                        <form onSubmit={handleConfirmRevision} className="p-6 flex flex-col gap-4 text-xs">
                            <div className="p-3 rounded-lg bg-surface border border-outline-variant">
                                <div className="font-semibold text-on-surface">
                                    {revising.id} — {revising.customer_name}
                                </div>
                                <div className="text-on-surface-variant">{revising.location}</div>
                            </div>
                            <textarea
                                rows={3}
                                required
                                value={revisionReason}
                                onChange={(e) => setRevisionReason(e.target.value)}
                                placeholder="Tuliskan alasan revisi data survey..."
                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-xs focus:border-primary focus:outline-none"
                            />
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setRevising(null)}
                                    className="px-4 py-2 rounded-lg border border-outline-variant font-semibold"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 rounded-lg bg-primary text-on-primary font-semibold hover:bg-primary-hover"
                                >
                                    Kirim Permintaan Revisi
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}

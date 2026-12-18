import { FileText, Printer, X } from 'lucide-react';
import { Fragment } from 'react';
import { StatusBadge } from '@/Shared/Components/StatusBadge';

export interface OfficialRabMaterial {
    idx: number;
    kode?: string | null;
    kategori?: string | null;
    material: string;
    qty_reksis: number;
    qty_installed?: number | null;
    qty_taken?: number | null;
    unit: string;
    harga_satuan: number | null;
    source?: string | null;
}

export interface OfficialRabJasa {
    idx: number;
    kategori?: string | null;
    deskripsi: string;
    qty_target: number;
    qty_realisasi?: number | null;
    unit: string;
    harga_satuan: number | null;
    catatan?: string | null;
}

export interface OfficialRabWoData {
    id: string;
    no_work_order: string;
    daftung_id: string | null;
    customer_name: string;
    job_description?: string | null;
    category: string;
    vendor: string;
    spk_number: string | null;
    start_date?: string | null;
    end_date?: string | null;
    location?: string | null;
    coordinates?: string | null;
    ulp?: string | null;
    penyulang?: string | null;
    daya?: string | null;
    tarif?: string | null;
    supervisor: string;
    supervisor1: string | null;
    supervisor2: string | null;
    approval_status: string | null;
    approver_name: string | null;
    approver_signature: string | null;
    creator_name?: string | null;
    creator_signature?: string | null;
    materials: OfficialRabMaterial[];
    jasa_items: OfficialRabJasa[];
}

interface OfficialWoRabDocumentProps {
    wo: OfficialRabWoData;
    canManageWo: boolean;
    editMode: boolean;
    onToggleEdit: () => void;
    matEdits: Record<number, number>;
    jasaEdits: Record<number, number>;
    onChangeMat: (idx: number, val: number) => void;
    onChangeJasa: (idx: number, val: number) => void;
    onSaveVolume: () => void;
    onClose: () => void;
}

const fmtNum = (v: number): string => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Math.round(v));
const roundThousand = (v: number): number => Math.round(v / 1000) * 1000;

export function OfficialWoRabDocument({
    wo,
    canManageWo,
    editMode,
    onToggleEdit,
    matEdits,
    jasaEdits,
    onChangeMat,
    onChangeJasa,
    onSaveVolume,
    onClose,
}: OfficialWoRabDocumentProps) {
    const paketTitle =
        wo.category === 'Paket 1'
            ? 'PAKET 1'
            : wo.category === 'Paket 2'
              ? 'PAKET 2'
              : 'TIANG BETON';

    const paketShort =
        wo.category === 'Paket 1'
            ? 'PAKET 1 JTM'
            : wo.category === 'Paket 2'
              ? 'PAKET 2 JTR'
              : 'TIANG BETON';

    // Group materials by kategori
    const matGroups = new Map<string, (OfficialRabMaterial & { volPlan: number; volReal: number; price: number; totPlan: number; totReal: number })[]>();
    for (const m of wo.materials) {
        const groupKey = (m.kategori || 'MATERIAL GARDU DISTRIBUSI DAN LENGKAPAN').toUpperCase();
        const volPlan = editMode ? (matEdits[m.idx] ?? m.qty_reksis) : m.qty_reksis;
        const volReal = Number(m.qty_installed ?? m.qty_taken ?? 0);
        const price = Number(m.harga_satuan ?? 0);
        const list = matGroups.get(groupKey) ?? [];
        list.push({ ...m, volPlan, volReal, price, totPlan: volPlan * price, totReal: volReal * price });
        matGroups.set(groupKey, list);
    }

    // Group jasa by kategori
    const jasaGroups = new Map<string, (OfficialRabJasa & { volPlan: number; volReal: number; price: number; totPlan: number; totReal: number })[]>();
    for (const j of wo.jasa_items) {
        const groupKey = (j.kategori || 'PEKERJAAN PEMBANGUNAN/PEMBONGKARAN SUTM/SKUTM').toUpperCase();
        const volPlan = editMode ? (jasaEdits[j.idx] ?? j.qty_target) : j.qty_target;
        const volReal = Number(j.qty_realisasi ?? 0);
        const price = Number(j.harga_satuan ?? 0);
        const list = jasaGroups.get(groupKey) ?? [];
        list.push({ ...j, volPlan, volReal, price, totPlan: volPlan * price, totReal: volReal * price });
        jasaGroups.set(groupKey, list);
    }

    const subMatPlan = Array.from(matGroups.values()).flat().reduce((s, r) => s + r.totPlan, 0);
    const subMatReal = Array.from(matGroups.values()).flat().reduce((s, r) => s + r.totReal, 0);
    const subJasaPlan = Array.from(jasaGroups.values()).flat().reduce((s, r) => s + r.totPlan, 0);
    const subJasaReal = Array.from(jasaGroups.values()).flat().reduce((s, r) => s + r.totReal, 0);

    const jumlahPlan = subMatPlan + subJasaPlan;
    const jumlahReal = subMatReal + subJasaReal;
    const ppnPlan = Math.round(jumlahPlan * 0.11);
    const ppnReal = Math.round(jumlahReal * 0.11);
    const totalPlan = jumlahPlan + ppnPlan;
    const totalReal = jumlahReal + ppnReal;

    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/65 overflow-y-auto p-2 sm:p-6">
            <div className="w-full max-w-5xl mx-auto my-2 flex flex-col rounded-2xl shadow-2xl bg-slate-100 border border-outline-variant">
                {/* Action Toolbar (Scrolls naturally with document, Hidden on Print) */}
                <div className="print:hidden px-5 py-3 bg-surface-lowest border-b border-outline-variant rounded-t-2xl flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-primary" />
                        <span className="text-xs font-semibold text-on-surface">
                            WORK_ORDER_{wo.no_work_order}
                        </span>
                        <StatusBadge label={wo.approval_status ?? 'PENDING'} dot />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {wo.approval_status !== 'APPROVED' && canManageWo && (
                            <button
                                type="button"
                                onClick={onToggleEdit}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                                    editMode
                                        ? 'bg-amber-50 text-amber-800 border-amber-300'
                                        : 'bg-surface-low text-on-surface border-outline-variant hover:bg-surface-container'
                                }`}
                            >
                                {editMode ? 'Mode Pratinjau Dokumen' : 'Edit Volume Rencana'}
                            </button>
                        )}
                        {editMode && wo.approval_status !== 'APPROVED' && (
                            <button
                                type="button"
                                onClick={onSaveVolume}
                                className="px-3.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                            >
                                Simpan Revisi Volume
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                        >
                            <Printer className="w-3.5 h-3.5" />
                            Cetak / Simpan PDF
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-low"
                            aria-label="Tutup dokumen"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Official PLN A4 Sheet */}
                <div className="p-3 sm:p-6 flex justify-center">
                    <article className="w-full max-w-[900px] bg-white text-black shadow-lg p-5 sm:p-8 flex flex-col gap-3 text-[11px] leading-snug">
                        {/* Top Box: Kop PLN + Judul + Metadata */}
                        <div className="border border-black">
                            {/* Row 1: Kop PT PLN */}
                            <div className="flex items-center gap-3 px-3 py-2 border-b border-black">
                                <div className="w-9 h-9 bg-amber-300 border border-black/20 flex items-center justify-center font-bold text-[11px] text-sky-900 shrink-0">
                                    PLN
                                </div>
                                <div className="font-bold text-[11px] leading-tight">
                                    <div>PT. PLN ( Persero )</div>
                                    <div>UID BANTEN</div>
                                    <div>UP3 BANTEN SELATAN</div>
                                </div>
                            </div>

                            {/* Row 2: Title & Vendor */}
                            <div className="text-center px-3 py-2.5 border-b border-black">
                                <h2 className="font-bold text-sm tracking-wide uppercase">
                                    WORK ORDER JASA PEMASARAN {paketTitle} UP3 BANTEN SELATAN
                                </h2>
                                <p className="text-[11px] font-semibold mt-0.5">KEPADA PENYEDIA B/J :</p>
                                <p className="font-bold text-xs underline uppercase mt-0.5">{wo.vendor}</p>
                            </div>

                            {/* Row 3: Metadata 2-Column Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-1 px-3 py-2.5 text-[11px]">
                                <div className="md:col-span-8 flex flex-col gap-0.5">
                                    <div className="grid grid-cols-12">
                                        <span className="col-span-4">Nama Pekerjaan</span>
                                        <span className="col-span-8 font-bold">
                                            : {wo.job_description || `Pembangunan Jaringan ${paketShort} Untuk Pelanggan ${wo.customer_name}`}
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-12">
                                        <span className="col-span-4">Nomor SPK</span>
                                        <span className="col-span-8 font-mono">: {wo.spk_number ?? '-'}</span>
                                    </div>
                                    <div className="grid grid-cols-12">
                                        <span className="col-span-4">No Work Order</span>
                                        <span className="col-span-8 font-mono font-semibold">: {wo.no_work_order}</span>
                                    </div>
                                    <div className="grid grid-cols-12">
                                        <span className="col-span-4">Tanggal Awal *)</span>
                                        <span className="col-span-8">: {wo.start_date ?? '02 Jan 2026'}</span>
                                    </div>
                                    <div className="grid grid-cols-12">
                                        <span className="col-span-4">Tanggal Akhir *)</span>
                                        <span className="col-span-8">: {wo.end_date ?? '31 Des 2026'}</span>
                                    </div>
                                    <div className="grid grid-cols-12">
                                        <span className="col-span-4">Pengawas</span>
                                        <div className="col-span-8">
                                            <div>: {wo.supervisor1 ?? wo.supervisor}</div>
                                            {wo.supervisor2 && <div className="pl-2">{wo.supervisor2}</div>}
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-12">
                                        <span className="col-span-4">Alamat</span>
                                        <span className="col-span-8">: {wo.location ?? '-'}</span>
                                    </div>
                                    <div className="grid grid-cols-12">
                                        <span className="col-span-4">Titik Koordinat</span>
                                        <span className="col-span-8 font-mono">: {wo.coordinates ?? '-'}</span>
                                    </div>
                                    <div className="grid grid-cols-12">
                                        <span className="col-span-4">ULP</span>
                                        <span className="col-span-8">: {wo.ulp ?? '-'}</span>
                                    </div>
                                    <div className="grid grid-cols-12">
                                        <span className="col-span-4">Penyulang</span>
                                        <span className="col-span-8">: {wo.penyulang ?? '-'}</span>
                                    </div>
                                </div>
                                <div className="md:col-span-4 flex flex-col gap-0.5">
                                    <div className="grid grid-cols-12">
                                        <span className="col-span-4">Daya</span>
                                        <span className="col-span-8 font-semibold">: {wo.daya ?? '-'}</span>
                                    </div>
                                    <div className="grid grid-cols-12">
                                        <span className="col-span-4">Tarif</span>
                                        <span className="col-span-8 font-semibold">: {wo.tarif ?? '-'}</span>
                                    </div>
                                    <div className="grid grid-cols-12">
                                        <span className="col-span-4">No. Daftung</span>
                                        <span className="col-span-8 font-mono">: {wo.daftung_id ?? '-'}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Unified Official Table: I. KELOMPOK MATERIAL + II. KELOMPOK JASA + REKAP */}
                        <div className="w-full overflow-x-auto">
                            <table className="w-full border-collapse border border-black text-[10.5px]">
                                <thead>
                                    <tr className="bg-slate-100 font-bold text-center">
                                        <th rowSpan={2} className="border border-black py-1.5 px-1.5 w-8">NO</th>
                                        <th rowSpan={2} className="border border-black py-1.5 px-2 w-24">NOMOR MATERIAL</th>
                                        <th rowSpan={2} className="border border-black py-1.5 px-2">URAIAN MATERIAL &amp; JASA</th>
                                        <th rowSpan={2} className="border border-black py-1.5 px-1.5 w-10">SAT</th>
                                        <th rowSpan={2} className="border border-black py-1.5 px-2 w-24">HARGA SATUAN</th>
                                        <th colSpan={2} className="border border-black py-1 px-2">RENCANA</th>
                                        <th colSpan={2} className="border border-black py-1 px-2">REALISASI</th>
                                        <th rowSpan={2} className="border border-black py-1.5 px-2 w-28">KETERANGAN</th>
                                    </tr>
                                    <tr className="bg-slate-100 font-bold text-center">
                                        <th className="border border-black py-1 px-1.5 w-12">VOL</th>
                                        <th className="border border-black py-1 px-2 w-24">TOTAL HARGA</th>
                                        <th className="border border-black py-1 px-1.5 w-12">VOL</th>
                                        <th className="border border-black py-1 px-2 w-24">TOTAL HARGA</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {/* SECTION I: KELOMPOK MATERIAL */}
                                    <tr className="font-bold bg-slate-50">
                                        <td className="border border-black py-1 px-1.5 text-center">I</td>
                                        <td colSpan={9} className="border border-black py-1 px-2 uppercase">
                                            KELOMPOK MATERIAL
                                        </td>
                                    </tr>
                                    {matGroups.size === 0 ? (
                                        <tr>
                                            <td colSpan={10} className="border border-black py-2 px-3 text-center text-slate-500 italic">
                                                Tidak ada item material.
                                            </td>
                                        </tr>
                                    ) : (
                                        Array.from(matGroups.entries()).map(([grpName, rows], gIdx) => (
                                            <Fragment key={`mg-${gIdx}`}>
                                                <tr className="font-bold">
                                                    <td className="border border-black py-1 px-1.5 text-center">{letters[gIdx] ?? gIdx + 1}</td>
                                                    <td colSpan={9} className="border border-black py-1 px-2 uppercase">
                                                        {grpName}
                                                    </td>
                                                </tr>
                                                {rows.map((m, rIdx) => (
                                                    <tr key={`m-${m.idx}`}>
                                                        <td className="border border-black py-1 px-1.5 text-center">{rIdx + 1}</td>
                                                        <td className="border border-black py-1 px-2 font-mono font-semibold text-center">
                                                            {m.kode ?? ''}
                                                        </td>
                                                        <td className="border border-black py-1 px-2 uppercase">{m.material}</td>
                                                        <td className="border border-black py-1 px-1.5 text-center">{m.unit}</td>
                                                        <td className="border border-black py-1 px-2 text-right font-mono">
                                                            {m.price > 0 ? `Rp ${fmtNum(m.price)}` : ''}
                                                        </td>
                                                        <td className="border border-black py-1 px-1.5 text-center font-mono">
                                                            {editMode && wo.approval_status !== 'APPROVED' ? (
                                                                <input
                                                                    type="number"
                                                                    value={m.volPlan}
                                                                    onChange={(e) => onChangeMat(m.idx, Number(e.target.value))}
                                                                    className="w-14 px-1 py-0.5 border border-primary rounded text-center font-mono bg-amber-50"
                                                                />
                                                            ) : (
                                                                m.volPlan
                                                            )}
                                                        </td>
                                                        <td className="border border-black py-1 px-2 text-right font-mono">
                                                            {m.totPlan > 0 ? `Rp ${fmtNum(m.totPlan)}` : ''}
                                                        </td>
                                                        <td className="border border-black py-1 px-1.5 text-center font-mono">
                                                            {m.volReal > 0 ? m.volReal : ''}
                                                        </td>
                                                        <td className="border border-black py-1 px-2 text-right font-mono">
                                                            {m.totReal > 0 ? `Rp ${fmtNum(m.totReal)}` : ''}
                                                        </td>
                                                        <td className="border border-black py-1 px-2 text-center">
                                                            {m.source || 'LOG UP3 BTS'}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </Fragment>
                                        ))
                                    )}

                                    {/* SECTION II: KELOMPOK JASA */}
                                    <tr className="font-bold bg-slate-50">
                                        <td className="border border-black py-1 px-1.5 text-center">II</td>
                                        <td colSpan={9} className="border border-black py-1 px-2 uppercase">
                                            KELOMPOK JASA
                                        </td>
                                    </tr>
                                    {jasaGroups.size === 0 ? (
                                        <tr>
                                            <td colSpan={10} className="border border-black py-2 px-3 text-center text-slate-500 italic">
                                                Tidak ada item pekerjaan jasa.
                                            </td>
                                        </tr>
                                    ) : (
                                        Array.from(jasaGroups.entries()).map(([grpName, rows], gIdx) => (
                                            <Fragment key={`jg-${gIdx}`}>
                                                <tr className="font-bold">
                                                    <td className="border border-black py-1 px-1.5 text-center">{letters[gIdx] ?? gIdx + 1}</td>
                                                    <td colSpan={9} className="border border-black py-1 px-2 uppercase">
                                                        {grpName}
                                                    </td>
                                                </tr>
                                                {rows.map((j, rIdx) => (
                                                    <tr key={`j-${j.idx}`}>
                                                        <td className="border border-black py-1 px-1.5 text-center">{rIdx + 1}</td>
                                                        <td className="border border-black py-1 px-2" />
                                                        <td className="border border-black py-1 px-2 uppercase">{j.deskripsi}</td>
                                                        <td className="border border-black py-1 px-1.5 text-center">{j.unit}</td>
                                                        <td className="border border-black py-1 px-2 text-right font-mono">
                                                            Rp {fmtNum(j.price)}
                                                        </td>
                                                        <td className="border border-black py-1 px-1.5 text-center font-mono">
                                                            {editMode && wo.approval_status !== 'APPROVED' ? (
                                                                <input
                                                                    type="number"
                                                                    step="0.001"
                                                                    value={j.volPlan}
                                                                    onChange={(e) => onChangeJasa(j.idx, Number(e.target.value))}
                                                                    className="w-14 px-1 py-0.5 border border-primary rounded text-center font-mono bg-amber-50"
                                                                />
                                                            ) : (
                                                                j.volPlan
                                                            )}
                                                        </td>
                                                        <td className="border border-black py-1 px-2 text-right font-mono">
                                                            Rp {fmtNum(j.totPlan)}
                                                        </td>
                                                        <td className="border border-black py-1 px-1.5 text-center font-mono">
                                                            {j.volReal > 0 ? j.volReal : ''}
                                                        </td>
                                                        <td className="border border-black py-1 px-2 text-right font-mono">
                                                            {j.totReal > 0 ? `Rp ${fmtNum(j.totReal)}` : ''}
                                                        </td>
                                                        <td className="border border-black py-1 px-2 text-center">
                                                            {j.catatan || 'KHS WO PLN'}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </Fragment>
                                        ))
                                    )}

                                    {/* FOOTER SUMMARY ROWS (EXACT PLN UP3 FORMAT) */}
                                    <tr className="font-bold">
                                        <td colSpan={5} className="border border-black py-1 px-2 text-right">
                                            SUBTOTAL MATERIAL
                                        </td>
                                        <td colSpan={2} className="border border-black py-1 px-2 text-right font-mono">
                                            {subMatPlan > 0 ? `Rp ${fmtNum(subMatPlan)}` : '-'}
                                        </td>
                                        <td colSpan={2} className="border border-black py-1 px-2 text-right font-mono">
                                            {subMatReal > 0 ? `Rp ${fmtNum(subMatReal)}` : '-'}
                                        </td>
                                        <td className="border border-black" />
                                    </tr>
                                    <tr className="font-bold">
                                        <td colSpan={5} className="border border-black py-1 px-2 text-right">
                                            SUBTOTAL JASA
                                        </td>
                                        <td colSpan={2} className="border border-black py-1 px-2 text-right font-mono">
                                            Rp {fmtNum(subJasaPlan)}
                                        </td>
                                        <td colSpan={2} className="border border-black py-1 px-2 text-right font-mono">
                                            Rp {fmtNum(subJasaReal)}
                                        </td>
                                        <td className="border border-black" />
                                    </tr>
                                    <tr className="font-bold">
                                        <td colSpan={5} className="border border-black py-1 px-2 text-right">
                                            JUMLAH
                                        </td>
                                        <td colSpan={2} className="border border-black py-1 px-2 text-right font-mono">
                                            Rp {fmtNum(jumlahPlan)}
                                        </td>
                                        <td colSpan={2} className="border border-black py-1 px-2 text-right font-mono">
                                            Rp {fmtNum(jumlahReal)}
                                        </td>
                                        <td className="border border-black" />
                                    </tr>
                                    <tr className="font-bold">
                                        <td colSpan={5} className="border border-black py-1 px-2 text-right">
                                            PPN (11%)
                                        </td>
                                        <td colSpan={2} className="border border-black py-1 px-2 text-right font-mono">
                                            Rp {fmtNum(ppnPlan)}
                                        </td>
                                        <td colSpan={2} className="border border-black py-1 px-2 text-right font-mono">
                                            Rp {fmtNum(ppnReal)}
                                        </td>
                                        <td className="border border-black" />
                                    </tr>
                                    <tr className="font-bold bg-slate-50">
                                        <td colSpan={5} className="border border-black py-1 px-2 text-right uppercase">
                                            TOTAL NILAI WO / RAB ({paketShort})
                                        </td>
                                        <td colSpan={2} className="border border-black py-1 px-2 text-right font-mono">
                                            Rp {fmtNum(totalPlan)}
                                        </td>
                                        <td colSpan={2} className="border border-black py-1 px-2 text-right font-mono">
                                            Rp {fmtNum(totalReal)}
                                        </td>
                                        <td className="border border-black" />
                                    </tr>
                                    <tr className="font-bold bg-slate-100">
                                        <td colSpan={5} className="border border-black py-1.5 px-2 text-right">
                                            DIBULATKAN
                                        </td>
                                        <td colSpan={2} className="border border-black py-1.5 px-2 text-right font-mono">
                                            Rp {fmtNum(roundThousand(totalPlan))}
                                        </td>
                                        <td colSpan={2} className="border border-black py-1.5 px-2 text-right font-mono">
                                            Rp {fmtNum(roundThousand(totalReal))}
                                        </td>
                                        <td className="border border-black" />
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        {/* Signature Box (Exact 2-Column PLN UP3 Format) */}
                        <div className="border border-black p-4 flex flex-col gap-4">
                            <p className="text-[10.5px]">
                                <strong className="underline">Catatan</strong> *) Mulai kegiatan disesuaikan dengan kondisi kesiapan sarana pendukung (Tiang Beton, Gardu Distribusi dll)
                            </p>
                            <div className="grid grid-cols-2 gap-8 text-center pt-1 pb-2">
                                <div className="flex flex-col items-center justify-between min-h-[115px]">
                                    <p className="font-bold uppercase">MENYETUJUI,</p>
                                    {wo.approver_signature ? (
                                        <img
                                            src={wo.approver_signature}
                                            alt="TTD Digital Asman Konstruksi"
                                            className="h-16 object-contain my-1"
                                        />
                                    ) : (
                                        <div className="h-16" />
                                    )}
                                    <div>
                                        <p className="font-bold underline uppercase">
                                            {wo.approver_name || 'ASMAN KONSTRUKSI'}
                                        </p>
                                        <p className="font-bold text-[10px] uppercase">ASMAN KONSTRUKSI</p>
                                    </div>
                                </div>

                                <div className="flex flex-col items-center justify-between min-h-[115px]">
                                    <p className="font-bold uppercase">DIBUAT OLEH,</p>
                                    {wo.creator_signature ? (
                                        <img
                                            src={wo.creator_signature}
                                            alt="TTD Digital Pembuat WO"
                                            className="h-16 object-contain my-1"
                                        />
                                    ) : (
                                        <div className="h-16" />
                                    )}
                                    <div>
                                        <p className="font-bold underline uppercase">
                                            {wo.creator_name || wo.supervisor1 || wo.supervisor}
                                        </p>
                                        <p className="font-bold text-[10px] uppercase">TC LOLA KONS</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </article>
                </div>
            </div>
        </div>
    );
}

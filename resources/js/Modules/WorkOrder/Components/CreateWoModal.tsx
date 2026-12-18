import { router } from '@inertiajs/react';
import { Building2, CheckCircle2, ClipboardCheck, Layers, PenTool, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { SignaturePad } from '@/Modules/WorkOrder/Components/SignaturePad';
import { StatusBadge } from '@/Shared/Components/StatusBadge';

export interface DaftungOption {
    id: string;
    customer_name: string;
    idpel?: string | null;
    tarif?: string | null;
    daya?: string | null;
    ulp?: string | null;
    location?: string | null;
    survey_id?: string | null;
    wo_issued?: string | null;
}

export interface ContractOption {
    id: string;
    spk_number: string;
    vendor_name: string;
    jenis_pekerjaan: string;
    sisa_pagu: number;
    supervisor_name?: string | null;
}

export interface SupervisorOption {
    id: string;
    name: string;
    role: string;
    category: string;
    unit?: string;
}

interface ExistingWoSummary {
    daftung_id: string | null;
    category: string;
    no_work_order: string;
}

interface CreateWoModalProps {
    daftungs: DaftungOption[];
    contracts: ContractOption[];
    supervisors: SupervisorOption[];
    existingWorkOrders: ExistingWoSummary[];
    defaultCreatorName: string;
    defaultCreatorRole: string;
    onClose: () => void;
}

type PackageKey = 'Paket 1' | 'Paket 2' | 'Tiang';

interface PackageDraft {
    enabled: boolean;
    contract_id: string;
    supervisor1: string;
    supervisor2: string;
    narahubung: string;
    phone: string;
}

const PACKAGE_META: {
    key: PackageKey;
    title: string;
    subtitle: string;
    codeTag: string;
    woCode: 'P1' | 'P2' | 'TB';
    activeCardClass: string;
    badgeClass: string;
    numberClass: string;
    showPicFields: boolean;
}[] = [
    {
        key: 'Paket 1',
        title: 'PAKET 1',
        subtitle: 'JTM, Gardu Distribusi & SKTM',
        codeTag: 'P1 • TM',
        woCode: 'P1',
        activeCardClass: 'border-amber-400 bg-amber-50/35 ring-1 ring-amber-200',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
        numberClass: 'bg-amber-50 text-amber-900 border-amber-200',
        showPicFields: false,
    },
    {
        key: 'Paket 2',
        title: 'PAKET 2',
        subtitle: 'JTR & Sambungan Rumah (SR)',
        codeTag: 'P2 • TR',
        woCode: 'P2',
        activeCardClass: 'border-indigo-400 bg-indigo-50/35 ring-1 ring-indigo-200',
        badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
        numberClass: 'bg-indigo-50 text-indigo-900 border-indigo-200',
        showPicFields: false,
    },
    {
        key: 'Tiang',
        title: 'WO TIANG',
        subtitle: 'Pengadaan & Penanaman Tiang Beton',
        codeTag: 'TB • Tiang',
        woCode: 'TB',
        activeCardClass: 'border-emerald-400 bg-emerald-50/35 ring-1 ring-emerald-200',
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        numberClass: 'bg-emerald-50 text-emerald-900 border-emerald-200',
        showPicFields: true,
    },
];

const fmtRp = (v: number): string =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(v);

function buildInitialDraft(
    key: PackageKey,
    contracts: ContractOption[],
    defaultSup1: string,
    defaultSup2: string
): PackageDraft {
    const matched = contracts.find((c) => c.jenis_pekerjaan === key) ?? contracts[0];
    return {
        enabled: key === 'Paket 1',
        contract_id: matched?.id ?? '',
        supervisor1: matched?.supervisor_name || defaultSup1,
        supervisor2: defaultSup2,
        narahubung: '',
        phone: '',
    };
}

export function CreateWoModal({
    daftungs,
    contracts,
    supervisors,
    existingWorkOrders,
    defaultCreatorName,
    defaultCreatorRole,
    onClose,
}: CreateWoModalProps) {
    const sup1List = useMemo(() => supervisors.filter((s) => s.category === 'Pengawas 1'), [supervisors]);
    const sup2List = useMemo(() => supervisors.filter((s) => s.category === 'Pengawas 2'), [supervisors]);
    const defaultSup1 = sup1List[0]?.name ?? '';
    const defaultSup2 = sup2List[0]?.name ?? '';

    const [daftungId, setDaftungId] = useState(daftungs[0]?.id ?? '');
    const [packages, setPackages] = useState<Record<PackageKey, PackageDraft>>(() => ({
        'Paket 1': buildInitialDraft('Paket 1', contracts, defaultSup1, defaultSup2),
        'Paket 2': buildInitialDraft('Paket 2', contracts, defaultSup1, ''),
        Tiang: buildInitialDraft('Tiang', contracts, defaultSup1, ''),
    }));

    const [creatorName, setCreatorName] = useState(defaultCreatorName);
    const [creatorRole, setCreatorRole] = useState(defaultCreatorRole);
    const [creatorSignature, setCreatorSignature] = useState('');
    const [catatan, setCatatan] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const selectedDaftung = useMemo(
        () => daftungs.find((d) => d.id === daftungId) ?? null,
        [daftungs, daftungId]
    );

    const issuedCategoriesForDaftung = useMemo(() => {
        if (!daftungId) return new Set<string>();
        return new Set(existingWorkOrders.filter((w) => w.daftung_id === daftungId).map((w) => w.category));
    }, [existingWorkOrders, daftungId]);

    const enabledKeys = useMemo(
        () => PACKAGE_META.map((m) => m.key).filter((k) => packages[k].enabled),
        [packages]
    );

    const year = new Date().getFullYear();
    const baseSeq = existingWorkOrders.length + 1;

    const previewNumberMap = useMemo(() => {
        let offset = 0;
        const map: Record<PackageKey, string> = {
            'Paket 1': '',
            'Paket 2': '',
            Tiang: '',
        };
        for (const meta of PACKAGE_META) {
            const seq = String(baseSeq + offset).padStart(4, '0');
            map[meta.key] = `${seq}.WO-${meta.woCode}/UP3-BTS/${year}`;
            if (packages[meta.key].enabled) {
                offset += 1;
            }
        }
        return map;
    }, [baseSeq, year, packages]);

    const updatePkg = (key: PackageKey, patch: Partial<PackageDraft>) => {
        setPackages((prev) => ({
            ...prev,
            [key]: { ...prev[key], ...patch },
        }));
    };

    const getContractsForCategory = (key: PackageKey): ContractOption[] => {
        const exact = contracts.filter((c) => c.jenis_pekerjaan === key);
        return exact.length > 0 ? exact : contracts;
    };

    const canSubmit =
        !submitting &&
        Boolean(daftungId) &&
        enabledKeys.length > 0 &&
        enabledKeys.every((k) => Boolean(packages[k].contract_id)) &&
        creatorName.trim().length > 0 &&
        creatorSignature.length > 0;

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!canSubmit) return;

        setSubmitting(true);
        router.post(
            '/wo',
            {
                daftung_id: daftungId,
                creator_name: creatorName.trim(),
                creator_role: creatorRole.trim(),
                creator_signature: creatorSignature,
                catatan: catatan.trim() || null,
                packages: enabledKeys.map((k) => ({
                    category: k,
                    contract_id: packages[k].contract_id,
                    supervisor1: packages[k].supervisor1 || null,
                    supervisor2: packages[k].supervisor2 || null,
                    narahubung: packages[k].narahubung.trim() || null,
                    phone: packages[k].phone.trim() || null,
                })),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    onClose();
                },
                onFinish: () => {
                    setSubmitting(false);
                },
            }
        );
    };

    return (
        <div className="fixed inset-0 z-50 bg-on-surface/50 overflow-y-auto p-3 sm:p-5 flex items-start justify-center">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="create-wo-modal-title"
                className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-6xl my-4 shadow-xl overflow-hidden"
            >
                {/* Modal Header */}
                <div className="bg-primary text-on-primary px-6 py-4 flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-on-primary/15 flex items-center justify-center shrink-0 mt-0.5">
                            <ClipboardCheck className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 id="create-wo-modal-title" className="font-headline text-lg font-bold leading-snug">
                                Inputan Apply Work Order (WO) — Paket 1, Paket 2 &amp; WO Tiang
                            </h2>
                            <p className="text-xs text-on-primary/80 mt-0.5 font-mono">
                                Format penomoran otomatis: [NO URUT].WO-[P1/P2/TB]/UP3-BTS/[TAHUN]
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup modal penerbitan WO"
                        className="p-1.5 rounded-lg text-on-primary/80 hover:text-on-primary hover:bg-on-primary/15 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Modal Form Body (Free-scrolling) */}
                <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-5">
                    {/* 1. Data Pelanggan Potensi Daftung */}
                    <section className="rounded-xl border border-primary/25 bg-primary/5 p-4 flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-primary" />
                                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                                    Data Pelanggan Daftar Tunggu (Siap Apply WO)
                                </span>
                            </div>
                            <span className="text-[11px] font-semibold text-primary bg-surface-lowest border border-primary/20 px-2.5 py-0.5 rounded-full">
                                Pilih 1–3 Kategori Pemasangan Sekaligus
                            </span>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                            <div className="lg:col-span-5">
                                <label
                                    htmlFor="wo-daftung-select"
                                    className="block text-[11px] font-semibold uppercase text-on-surface-variant mb-1"
                                >
                                    Pilih Pelanggan Daftar Tunggu *
                                </label>
                                <select
                                    id="wo-daftung-select"
                                    value={daftungId}
                                    onChange={(e) => setDaftungId(e.target.value)}
                                    required
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-sm font-medium text-on-surface focus:border-primary focus:outline-none"
                                >
                                    {daftungs.length === 0 ? (
                                        <option value="">-- Belum ada data Daftar Tunggu --</option>
                                    ) : (
                                        daftungs.map((d) => (
                                            <option key={d.id} value={d.id}>
                                                {d.id} — {d.customer_name} {d.ulp ? `(${d.ulp})` : ''}
                                            </option>
                                        ))
                                    )}
                                </select>
                            </div>

                            {selectedDaftung && (
                                <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3 bg-surface-lowest border border-outline-variant rounded-lg p-3 text-xs">
                                    <div>
                                        <p className="text-[10px] uppercase font-semibold text-outline">Nama Pelanggan</p>
                                        <p className="font-bold text-on-surface mt-0.5 truncate">{selectedDaftung.customer_name}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] uppercase font-semibold text-outline">IDPEL / ULP</p>
                                        <p className="font-semibold text-on-surface mt-0.5 truncate">
                                            {selectedDaftung.idpel || '-'} · {selectedDaftung.ulp || '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] uppercase font-semibold text-outline">Tarif / Daya</p>
                                        <p className="font-semibold text-on-surface mt-0.5">
                                            {selectedDaftung.tarif || '-'} / {selectedDaftung.daya || '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] uppercase font-semibold text-outline">Status Daftung</p>
                                        <div className="mt-0.5">
                                            <StatusBadge label={selectedDaftung.wo_issued || 'Belum WO'} />
                                        </div>
                                    </div>
                                    {selectedDaftung.location && (
                                        <div className="col-span-2 sm:col-span-4 pt-1 border-t border-outline-variant/60 flex items-center gap-1.5 text-[11px] text-on-surface-variant">
                                            <Building2 className="w-3.5 h-3.5 text-outline shrink-0" />
                                            <span className="truncate">Alamat: {selectedDaftung.location}</span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </section>

                    {/* 2. 3 Kartu Kategori Pemasangan Sejajar */}
                    <section className="flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                                <Layers className="w-4 h-4 text-primary" />
                                <span>Pilih Kategori Pemasangan Work Order</span>
                            </div>
                            <span className="text-xs text-on-surface-variant">
                                Aktif: <strong className="text-primary">{enabledKeys.length}</strong> dari 3 kategori
                            </span>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                            {PACKAGE_META.map((meta) => {
                                const draft = packages[meta.key];
                                const catContracts = getContractsForCategory(meta.key);
                                const alreadyIssued = issuedCategoriesForDaftung.has(meta.key);

                                return (
                                    <div
                                        key={meta.key}
                                        className={`rounded-xl border p-4 flex flex-col gap-3 transition-all ${
                                            draft.enabled
                                                ? meta.activeCardClass
                                                : 'border-outline-variant bg-surface/50 opacity-75 hover:opacity-100'
                                        }`}
                                    >
                                        {/* Card Header with Checkbox + Preview WO Number */}
                                        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-outline-variant/70">
                                            <label className="flex items-start gap-2.5 cursor-pointer select-none min-w-0">
                                                <input
                                                    type="checkbox"
                                                    checked={draft.enabled}
                                                    onChange={(e) => updatePkg(meta.key, { enabled: e.target.checked })}
                                                    className="mt-0.5 w-4 h-4 rounded accent-primary cursor-pointer shrink-0"
                                                />
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        <span className="text-xs font-bold text-on-surface">{meta.title}</span>
                                                        <span
                                                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${meta.badgeClass}`}
                                                        >
                                                            {meta.codeTag}
                                                        </span>
                                                    </div>
                                                    <p className="text-[11px] text-on-surface-variant leading-tight mt-0.5">
                                                        {meta.subtitle}
                                                    </p>
                                                </div>
                                            </label>
                                        </div>

                                        {/* Preview Nomor WO */}
                                        <div className="flex items-center justify-between gap-2">
                                            <span
                                                className={`font-mono text-[11px] font-semibold px-2 py-1 rounded-md border ${meta.numberClass}`}
                                            >
                                                {previewNumberMap[meta.key]}
                                            </span>
                                            {alreadyIssued && (
                                                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                                                    Sudah Ada WO
                                                </span>
                                            )}
                                        </div>

                                        {/* Form Fields per Package */}
                                        <div className={`flex flex-col gap-2.5 ${!draft.enabled ? 'pointer-events-none opacity-60' : ''}`}>
                                            <div>
                                                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                                                    Kontrak KHS &amp; Vendor Pelaksana *
                                                </label>
                                                <select
                                                    value={draft.contract_id}
                                                    onChange={(e) => {
                                                        const nextId = e.target.value;
                                                        const chosen = catContracts.find((c) => c.id === nextId);
                                                        updatePkg(meta.key, {
                                                            contract_id: nextId,
                                                            supervisor1: chosen?.supervisor_name || draft.supervisor1,
                                                        });
                                                    }}
                                                    disabled={!draft.enabled}
                                                    className="w-full px-2.5 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs font-medium text-on-surface focus:border-primary focus:outline-none"
                                                >
                                                    {catContracts.length === 0 ? (
                                                        <option value="">-- Belum ada kontrak KHS aktif --</option>
                                                    ) : (
                                                        catContracts.map((c) => (
                                                            <option key={c.id} value={c.id}>
                                                                {c.vendor_name} — {c.spk_number} (Sisa {fmtRp(c.sisa_pagu)})
                                                            </option>
                                                        ))
                                                    )}
                                                </select>
                                            </div>

                                            {meta.showPicFields && (
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div>
                                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                                                            Narahubung (PIC)
                                                        </label>
                                                        <input
                                                            type="text"
                                                            placeholder="Nama PIC Vendor"
                                                            value={draft.narahubung}
                                                            onChange={(e) => updatePkg(meta.key, { narahubung: e.target.value })}
                                                            disabled={!draft.enabled}
                                                            className="w-full px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface-lowest text-xs focus:border-primary focus:outline-none"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                                                            No. Telepon
                                                        </label>
                                                        <input
                                                            type="text"
                                                            placeholder="0812-xxxx-xxxx"
                                                            value={draft.phone}
                                                            onChange={(e) => updatePkg(meta.key, { phone: e.target.value })}
                                                            disabled={!draft.enabled}
                                                            className="w-full px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface-lowest text-xs focus:border-primary focus:outline-none"
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            <div>
                                                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                                                    Pengawas 1 (UP3) *
                                                </label>
                                                <select
                                                    value={draft.supervisor1}
                                                    onChange={(e) => updatePkg(meta.key, { supervisor1: e.target.value })}
                                                    disabled={!draft.enabled}
                                                    className="w-full px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface-lowest text-xs text-on-surface focus:border-primary focus:outline-none"
                                                >
                                                    <option value="">-- Pilih Pengawas 1 --</option>
                                                    {sup1List.map((s) => (
                                                        <option key={s.id} value={s.name}>
                                                            {s.name} ({s.role})
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                                                    Pengawas 2 (TL Teknik ULP)
                                                </label>
                                                <select
                                                    value={draft.supervisor2}
                                                    onChange={(e) => updatePkg(meta.key, { supervisor2: e.target.value })}
                                                    disabled={!draft.enabled}
                                                    className="w-full px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface-lowest text-xs text-on-surface focus:border-primary focus:outline-none"
                                                >
                                                    <option value="">— (Kosong / Tanpa Pengawas 2)</option>
                                                    {sup2List.map((s) => (
                                                        <option key={s.id} value={s.name}>
                                                            {s.name} ({s.role})
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    {/* 3. Penanggung Jawab Pembuat Work Order & Tanda Tangan Digital */}
                    <section className="rounded-xl border border-outline-variant bg-surface p-4 flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant/70">
                            <div className="flex items-center gap-2">
                                <PenTool className="w-4 h-4 text-primary" />
                                <div>
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-on-surface">
                                        Penanggung Jawab Pembuat Work Order (Admin WO)
                                    </h3>
                                    <p className="text-[11px] text-on-surface-variant">
                                        1x tanda tangan digital berlaku untuk semua kategori WO yang dicentang di atas.
                                    </p>
                                </div>
                            </div>
                            {creatorSignature && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Tanda Tangan Tersemat
                                </span>
                            )}
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                            <div className="lg:col-span-5 flex flex-col gap-3">
                                <div>
                                    <label
                                        htmlFor="wo-creator-name"
                                        className="block text-[11px] font-semibold text-on-surface-variant mb-1"
                                    >
                                        Nama Pembuat / Penanggung Jawab *
                                    </label>
                                    <input
                                        id="wo-creator-name"
                                        type="text"
                                        required
                                        value={creatorName}
                                        onChange={(e) => setCreatorName(e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-sm font-medium text-on-surface focus:border-primary focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="wo-creator-role"
                                        className="block text-[11px] font-semibold text-on-surface-variant mb-1"
                                    >
                                        Jabatan / Posisi *
                                    </label>
                                    <input
                                        id="wo-creator-role"
                                        type="text"
                                        required
                                        value={creatorRole}
                                        onChange={(e) => setCreatorRole(e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-sm text-on-surface focus:border-primary focus:outline-none"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="wo-catatan"
                                        className="block text-[11px] font-semibold text-on-surface-variant mb-1"
                                    >
                                        Catatan Tambahan (Opsional)
                                    </label>
                                    <input
                                        id="wo-catatan"
                                        type="text"
                                        placeholder="Contoh: Mulai kegiatan disesuaikan kesiapan sarana pendukung..."
                                        value={catatan}
                                        onChange={(e) => setCatatan(e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs text-on-surface focus:border-primary focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div className="lg:col-span-7">
                                <SignaturePad
                                    label="Tanda Tangan Digital Pembuat WO *"
                                    onChange={setCreatorSignature}
                                />
                            </div>
                        </div>
                    </section>

                    {/* Footer Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-outline-variant">
                        <div className="text-xs text-on-surface-variant">
                            {enabledKeys.length === 0 ? (
                                <span className="text-rose-600 font-semibold">
                                    Pilih minimal 1 kategori pemasangan (Paket 1, Paket 2, atau WO Tiang).
                                </span>
                            ) : !creatorSignature ? (
                                <span>
                                    Terpilih <strong className="text-on-surface">{enabledKeys.join(', ')}</strong> — bubuhkan tanda tangan digital untuk melanjutkan.
                                </span>
                            ) : (
                                <span className="text-emerald-700 font-medium">
                                    Siap menerbitkan {enabledKeys.length} Work Order ({enabledKeys.join(', ')}) ke antrean Asman Konstruksi.
                                </span>
                            )}
                        </div>

                        <div className="flex items-center gap-2.5">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-sm font-semibold text-on-surface-variant hover:bg-surface"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={!canSubmit}
                                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover disabled:opacity-50"
                            >
                                <ClipboardCheck className="w-4 h-4" />
                                <span>
                                    {submitting
                                        ? 'Menerbitkan...'
                                        : `Terbitkan ${enabledKeys.length > 0 ? enabledKeys.length : ''} Work Order`}
                                </span>
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}

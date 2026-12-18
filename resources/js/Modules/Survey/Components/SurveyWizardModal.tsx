import { router } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    Camera,
    Check,
    Crosshair,
    Download,
    Plus,
    Send,
    Trash2,
    X,
} from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { GeotagMap } from '@/Modules/Survey/Components/GeotagMap';
import { PowerTierSelect } from '@/Modules/Survey/Components/PowerTierSelect';
import { isNonLineConstruction, lookupPowerSpec } from '@/Modules/Survey/lib/powerLimiterStandard';

export interface WizardPole {
    id?: string;
    name?: string;
    network_type: 'JTM' | 'JTR';
    pole_status: string;
    pole_type: string;
    std: string;
    a3cs?: string;
    lv_twisted?: string;
    conductor_length: number;
    qty: number;
    lat: number | null;
    lng: number | null;
    note: string;
}

export interface SurveyWizardDraft {
    id?: string;
    nama_dasar: string;
    jumlah_unit: string;
    daya_per_unit: string;
    idpel: string;
    officer_name: string;
    daya_lama: string;
    tarif_lama: string;
    daya_baru: string;
    tarif_baru: string;
    kampung: string;
    desa: string;
    kecamatan: string;
    kabupaten: string;
    address: string;
    latitude: string;
    longitude: string;
    ulp: string;
    penyulang: string;
    gardu_induk: string;
    gardu: string;
    perluasan_jtm: string;
    tipe_gardu: string;
    kapasitas_trafo: string;
    jumlah_kabel_naik: string;
    perluasan_jtr: string;
    trafo_lama: string;
    trafo_baru: string;
    jenis_pekerjaan_gardu: string;
    jumlah_kubikel_lbs: string;
    location_photos: string[];
    poles: WizardPole[];
}

interface SurveyWizardModalProps {
    initialDraft: SurveyWizardDraft;
    ulps: { id: string; name: string }[];
    penyulangs: { id: string; name: string; gardu_induk: string | null; ulp: string | null }[];
    constructionRules: { network: string; tiang_list: string[]; konstruksi_list: string[] }[];
    onClose: () => void;
}

const STEPS = [
    { num: 1, label: 'Data Pelanggan' },
    { num: 2, label: 'Data Teknis' },
    { num: 3, label: 'Konstruksi JTM' },
    { num: 4, label: 'Konstruksi JTR' },
    { num: 5, label: 'Review & Simpan' },
] as const;

export function SurveyWizardModal({
    initialDraft,
    ulps,
    penyulangs,
    constructionRules,
    onClose,
}: SurveyWizardModalProps) {
    const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
    const [draft, setDraft] = useState<SurveyWizardDraft>(initialDraft);
    const [submitting, setSubmitting] = useState(false);
    const [gettingGps, setGettingGps] = useState(false);

    // Inline pole creator states for Step 3 (JTM) & Step 4 (JTR)
    const jtmRule = constructionRules.find((r) => r.network.toLowerCase() === 'jtm');
    const jtrRule = constructionRules.find((r) => r.network.toLowerCase() === 'jtr');

    const [newTm, setNewTm] = useState<WizardPole>({
        network_type: 'JTM',
        pole_status: 'Baru',
        pole_type: jtmRule?.tiang_list[0] ?? '12/200',
        std: jtmRule?.konstruksi_list[0] ?? 'TM - 1B',
        a3cs: 'A3CS 150mm2',
        conductor_length: 40,
        qty: 1,
        lat: Number(initialDraft.latitude) || -6.3592,
        lng: Number(initialDraft.longitude) || 106.2481,
        note: '',
    });

    const [newTr, setNewTr] = useState<WizardPole>({
        network_type: 'JTR',
        pole_status: 'Baru',
        pole_type: jtrRule?.tiang_list[0] ?? '9/200',
        std: jtrRule?.konstruksi_list[0] ?? 'TR - 1B',
        lv_twisted: 'NFA2X-T 3x70+1x70',
        conductor_length: 35,
        qty: 1,
        lat: Number(initialDraft.latitude) || -6.3592,
        lng: Number(initialDraft.longitude) || 106.2481,
        note: '',
    });

    const computedCustomerName =
        draft.jumlah_unit && draft.daya_per_unit
            ? `${draft.nama_dasar.trim()} ${draft.jumlah_unit} x ${draft.daya_per_unit}`
            : draft.nama_dasar.trim();

    const computedLocation =
        [draft.kampung, draft.desa, draft.kecamatan, draft.kabupaten]
            .map((s) => s.trim())
            .filter(Boolean)
            .join(', ') || 'UP3 Banten Selatan';

    const jobType = draft.daya_lama ? 'Perubahan Daya' : 'Pasang Baru';
    const powerSpec = lookupPowerSpec(draft.daya_baru);

    const tmPoles = draft.poles.filter((p) => p.network_type === 'JTM');
    const trPoles = draft.poles.filter((p) => p.network_type === 'JTR');

    const handleGetGps = () => {
        if (!navigator.geolocation) return;
        setGettingGps(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setDraft((prev) => ({
                    ...prev,
                    latitude: pos.coords.latitude.toFixed(6),
                    longitude: pos.coords.longitude.toFixed(6),
                }));
                setGettingGps(false);
            },
            () => setGettingGps(false),
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files) return;
        Array.from(files).forEach((file) => {
            const reader = new FileReader();
            reader.onload = () => {
                if (typeof reader.result === 'string') {
                    setDraft((prev) => ({
                        ...prev,
                        location_photos: [...prev.location_photos, reader.result as string],
                    }));
                }
            };
            reader.readAsDataURL(file);
        });
        e.target.value = '';
    };

    const handlePenyulangChange = (penyulangName: string) => {
        const match = penyulangs.find((p) => p.name === penyulangName);
        setDraft((prev) => ({
            ...prev,
            penyulang: penyulangName,
            gardu_induk: match?.gardu_induk ?? prev.gardu_induk,
            ulp: match?.ulp ?? prev.ulp,
        }));
    };

    const addPole = (network: 'JTM' | 'JTR') => {
        const source = network === 'JTM' ? newTm : newTr;
        const nonLine = isNonLineConstruction(network, source.std);
        const pole: WizardPole = {
            ...source,
            pole_type: nonLine ? '' : source.pole_type,
            conductor_length: nonLine ? 0 : source.conductor_length,
        };
        setDraft((prev) => ({ ...prev, poles: [...prev.poles, pole] }));
    };

    const removePoleAt = (indexInFull: number) => {
        setDraft((prev) => ({
            ...prev,
            poles: prev.poles.filter((_, idx) => idx !== indexInFull),
        }));
    };

    const handleExportJson = () => {
        const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `draf-survey-${(draft.nama_dasar || 'offline').replace(/\s+/g, '_')}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleSubmit = (submitAp2t: boolean) => {
        if (!computedCustomerName) {
            setStep(1);
            return;
        }
        setSubmitting(true);

        const payload = {
            customer_name: computedCustomerName,
            nama_dasar: draft.nama_dasar,
            jumlah_unit: draft.jumlah_unit ? Number(draft.jumlah_unit) : null,
            daya_per_unit: draft.daya_per_unit || null,
            idpel: draft.idpel || null,
            job_type: jobType,
            officer_name: draft.officer_name || null,
            daya_lama: draft.daya_lama || null,
            tarif_lama: draft.tarif_lama || null,
            daya_baru: draft.daya_baru || null,
            tarif_baru: draft.tarif_baru || null,
            daya: draft.daya_baru || null,
            tarif: draft.tarif_baru || null,
            kampung: draft.kampung || null,
            desa: draft.desa || null,
            kecamatan: draft.kecamatan || null,
            kabupaten: draft.kabupaten || null,
            location: computedLocation,
            address: draft.address || null,
            latitude: draft.latitude ? Number(draft.latitude) : null,
            longitude: draft.longitude ? Number(draft.longitude) : null,
            ulp: draft.ulp || null,
            penyulang: draft.penyulang || null,
            gardu_induk: draft.gardu_induk || null,
            gardu: draft.gardu || null,
            perluasan_jtm: draft.perluasan_jtm || null,
            tipe_gardu: draft.tipe_gardu || null,
            kapasitas_trafo: draft.kapasitas_trafo || null,
            jumlah_kabel_naik: draft.jumlah_kabel_naik || null,
            perluasan_jtr: draft.perluasan_jtr || null,
            trafo_lama: draft.trafo_lama || null,
            trafo_baru: draft.trafo_baru || null,
            jenis_pekerjaan_gardu: draft.jenis_pekerjaan_gardu || null,
            jumlah_kubikel_lbs: draft.jumlah_kubikel_lbs || null,
            location_photos: draft.location_photos,
            submit_ap2t: submitAp2t,
            poles: draft.poles.map((p) => ({ ...p })),
        };

        const options = {
            preserveScroll: true,
            onFinish: () => setSubmitting(false),
            onSuccess: () => onClose(),
        };

        if (draft.id) {
            router.put(`/survey/${draft.id}`, payload, options);
        } else {
            router.post('/survey', payload, options);
        }
    };

    const outputPackages = [
        ...(tmPoles.length > 0 || draft.perluasan_jtm === 'YA' || draft.kapasitas_trafo ? ['Paket 1 (JTM & Gardu)'] : []),
        ...(trPoles.length > 0 || draft.perluasan_jtr === 'YA' ? ['Paket 2 (JTR & SR)'] : []),
        ...(draft.poles.some((p) => p.pole_status !== 'Eksisting' && p.pole_type) ? ['WO Tiang Beton'] : []),
    ];

    return (
        <div className="fixed inset-0 z-50 bg-on-surface/45 flex items-center justify-center p-3 sm:p-5">
            <div className="w-full max-w-5xl max-h-[92vh] bg-surface-lowest border border-outline-variant rounded-2xl flex flex-col overflow-hidden shadow-xl">
                {/* Modal Header */}
                <header className="px-6 py-4 bg-primary text-on-primary flex items-center justify-between gap-4">
                    <div>
                        <p className="font-mono text-[11px] uppercase tracking-wider text-accent-soft">
                            {draft.id ? `Edit Survey ${draft.id}` : 'Form Survey Pelanggan Baru'} • Tahap {step} dari 5
                        </p>
                        <h2 className="font-headline text-lg font-semibold">
                            {STEPS[step - 1].label}
                        </h2>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleExportJson}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-on-primary/15 hover:bg-on-primary/25 text-xs font-semibold"
                        >
                            <Download className="w-3.5 h-3.5" />
                            Ekspor Draf JSON
                        </button>
                        <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-on-primary/15">
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </header>

                {/* 5-Step Progress Tabs */}
                <nav className="px-6 py-2.5 bg-surface border-b border-outline-variant flex items-center gap-2 overflow-x-auto">
                    {STEPS.map((s) => (
                        <button
                            key={s.num}
                            type="button"
                            onClick={() => setStep(s.num)}
                            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                                step === s.num
                                    ? 'bg-primary text-on-primary'
                                    : 'bg-surface-lowest border border-outline-variant text-on-surface-variant hover:text-on-surface'
                            }`}
                        >
                            <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                                    step === s.num ? 'bg-on-primary text-primary' : 'bg-surface-low text-primary'
                                }`}
                            >
                                {step > s.num ? <Check className="w-3 h-3" /> : s.num}
                            </span>
                            {s.label}
                        </button>
                    ))}
                </nav>

                {/* Wizard Body */}
                <div className="flex-1 overflow-y-auto p-6">
                    {step === 1 && (
                        <div className="flex flex-col gap-5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-semibold text-on-surface mb-1">
                                        Nama Pelanggan / Perumahan *
                                    </label>
                                    <input
                                        type="text"
                                        value={draft.nama_dasar}
                                        onChange={(e) => setDraft((p) => ({ ...p, nama_dasar: e.target.value }))}
                                        placeholder="mis. PT. BANTEN AGRO MANDIRI atau PERUM GRIYA INDAH"
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm focus:border-primary focus:outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-on-surface mb-1">
                                        Kolektif: Jumlah Unit (opsional)
                                    </label>
                                    <input
                                        type="number"
                                        min={1}
                                        value={draft.jumlah_unit}
                                        onChange={(e) => setDraft((p) => ({ ...p, jumlah_unit: e.target.value }))}
                                        placeholder="mis. 20"
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-on-surface mb-1">
                                        Daya per Unit (Kolektif)
                                    </label>
                                    <input
                                        type="text"
                                        value={draft.daya_per_unit}
                                        onChange={(e) => setDraft((p) => ({ ...p, daya_per_unit: e.target.value }))}
                                        placeholder="mis. 1.300 VA"
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 p-4 rounded-xl bg-surface border border-outline-variant">
                                <div>
                                    <label className="block text-xs font-semibold text-on-surface mb-1">Daya Lama (Isi jika Tambah Daya)</label>
                                    <PowerTierSelect
                                        value={draft.daya_lama}
                                        onChange={(val) => setDraft((p) => ({ ...p, daya_lama: val }))}
                                        placeholder="Kosong = Pasang Baru"
                                        title="Pilih Daya Lama Pelanggan"
                                        allowClear
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-on-surface mb-1">Tarif Lama</label>
                                    <input
                                        type="text"
                                        value={draft.tarif_lama}
                                        onChange={(e) => setDraft((p) => ({ ...p, tarif_lama: e.target.value }))}
                                        placeholder="mis. R-1"
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-on-surface mb-1">Daya Baru *</label>
                                    <PowerTierSelect
                                        value={draft.daya_baru}
                                        onChange={(val) => setDraft((p) => ({ ...p, daya_baru: val }))}
                                        placeholder="Pilih Tangga Daya PLN..."
                                        title="Pilih Daya Baru (Standar PLN)"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-on-surface mb-1">Tarif Baru</label>
                                    <input
                                        type="text"
                                        value={draft.tarif_baru}
                                        onChange={(e) => setDraft((p) => ({ ...p, tarif_baru: e.target.value }))}
                                        placeholder="mis. I-2 / B-2 / R-2"
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs"
                                    />
                                </div>
                                {powerSpec && (
                                    <div className="sm:col-span-2 lg:col-span-4 px-3 py-2 rounded-lg bg-primary-container text-primary text-xs font-medium">
                                        <strong>Jenis Permohonan:</strong> {jobType} • <strong>Pembatas:</strong> {powerSpec.breakerLabel} • <strong>Meter:</strong> {powerSpec.kwhMeter}
                                        {powerSpec.ctRatio ? ` • CT ${powerSpec.ctRatio}` : ''}
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                                <input
                                    type="text"
                                    placeholder="Kampung / Jalan"
                                    value={draft.kampung}
                                    onChange={(e) => setDraft((p) => ({ ...p, kampung: e.target.value }))}
                                    className="px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                />
                                <input
                                    type="text"
                                    placeholder="Desa / Kelurahan"
                                    value={draft.desa}
                                    onChange={(e) => setDraft((p) => ({ ...p, desa: e.target.value }))}
                                    className="px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                />
                                <input
                                    type="text"
                                    placeholder="Kecamatan"
                                    value={draft.kecamatan}
                                    onChange={(e) => setDraft((p) => ({ ...p, kecamatan: e.target.value }))}
                                    className="px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                />
                                <input
                                    type="text"
                                    placeholder="Kabupaten / Kota"
                                    value={draft.kabupaten}
                                    onChange={(e) => setDraft((p) => ({ ...p, kabupaten: e.target.value }))}
                                    className="px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                                <div>
                                    <label className="block text-xs font-semibold text-on-surface mb-1">IDPEL (opsional)</label>
                                    <input
                                        type="text"
                                        value={draft.idpel}
                                        onChange={(e) => setDraft((p) => ({ ...p, idpel: e.target.value }))}
                                        placeholder="53211..."
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant font-mono text-xs"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-on-surface mb-1">Latitude</label>
                                    <input
                                        type="text"
                                        value={draft.latitude}
                                        onChange={(e) => setDraft((p) => ({ ...p, latitude: e.target.value }))}
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant font-mono text-xs"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-on-surface mb-1">Longitude</label>
                                    <input
                                        type="text"
                                        value={draft.longitude}
                                        onChange={(e) => setDraft((p) => ({ ...p, longitude: e.target.value }))}
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant font-mono text-xs"
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={handleGetGps}
                                    disabled={gettingGps}
                                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-surface-low border border-outline-variant text-xs font-semibold text-primary hover:bg-primary-container"
                                >
                                    <Crosshair className="w-4 h-4" />
                                    {gettingGps ? 'Mengambil GPS...' : 'Ambil GPS'}
                                </button>
                            </div>

                            <div className="flex flex-col gap-2">
                                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-dashed border-primary/50 bg-surface text-xs font-semibold text-primary w-fit cursor-pointer hover:bg-primary-container">
                                    <Camera className="w-4 h-4" />
                                    <span>Unggah Foto Lokasi ({draft.location_photos.length})</span>
                                    <input type="file" accept="image/*" multiple onChange={handlePhotoUpload} className="hidden" />
                                </label>
                                {draft.location_photos.length > 0 && (
                                    <div className="flex flex-wrap gap-2">
                                        {draft.location_photos.map((url, idx) => (
                                            <div key={idx} className="relative w-20 h-20 rounded-lg overflow-hidden border border-outline-variant">
                                                <img src={url} alt={`Lokasi ${idx + 1}`} className="w-full h-full object-cover" />
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setDraft((p) => ({
                                                            ...p,
                                                            location_photos: p.location_photos.filter((_, i) => i !== idx),
                                                        }))
                                                    }
                                                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-on-surface/70 text-white flex items-center justify-center"
                                                >
                                                    <X className="w-3 h-3" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-xs font-semibold text-on-surface mb-1">Penyulang 20 kV</label>
                                <select
                                    value={draft.penyulang}
                                    onChange={(e) => handlePenyulangChange(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                >
                                    <option value="">-- Pilih Penyulang --</option>
                                    {penyulangs.map((p) => (
                                        <option key={p.id} value={p.name}>
                                            {p.name} ({p.ulp ?? '-'})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-on-surface mb-1">Gardu Induk (auto)</label>
                                <input
                                    type="text"
                                    value={draft.gardu_induk}
                                    onChange={(e) => setDraft((p) => ({ ...p, gardu_induk: e.target.value }))}
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-on-surface mb-1">ULP</label>
                                <select
                                    value={draft.ulp}
                                    onChange={(e) => setDraft((p) => ({ ...p, ulp: e.target.value }))}
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                >
                                    {ulps.map((u) => (
                                        <option key={u.id} value={u.name}>{u.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-on-surface mb-1">Kode Gardu Eksisting</label>
                                <input
                                    type="text"
                                    value={draft.gardu}
                                    onChange={(e) => setDraft((p) => ({ ...p, gardu: e.target.value }))}
                                    placeholder="mis. GD-RKB-014"
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-on-surface mb-1">Perluasan JTM</label>
                                <select
                                    value={draft.perluasan_jtm}
                                    onChange={(e) => setDraft((p) => ({ ...p, perluasan_jtm: e.target.value }))}
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                >
                                    <option value="TIDAK">TIDAK</option>
                                    <option value="YA">YA</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-on-surface mb-1">Perluasan JTR</label>
                                <select
                                    value={draft.perluasan_jtr}
                                    onChange={(e) => setDraft((p) => ({ ...p, perluasan_jtr: e.target.value }))}
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                >
                                    <option value="TIDAK">TIDAK</option>
                                    <option value="YA">YA</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-on-surface mb-1">Tipe Gardu</label>
                                <select
                                    value={draft.tipe_gardu}
                                    onChange={(e) => setDraft((p) => ({ ...p, tipe_gardu: e.target.value }))}
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                >
                                    <option value="">Tidak Ada Pembangunan Gardu</option>
                                    <option value="Gardu Cantol">Gardu Cantol</option>
                                    <option value="Gardu Portal">Gardu Portal</option>
                                    <option value="Gardu Beton">Gardu Beton</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-on-surface mb-1">Kapasitas Trafo</label>
                                <select
                                    value={draft.kapasitas_trafo}
                                    onChange={(e) => setDraft((p) => ({ ...p, kapasitas_trafo: e.target.value }))}
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                >
                                    <option value="">Tidak Ada Trafo Baru</option>
                                    {['50 kVA', '100 kVA', '160 kVA', '250 kVA', '400 kVA', '630 kVA'].map((k) => (
                                        <option key={k} value={k}>{k}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-on-surface mb-1">Jumlah Kabel Naik / Jurusan</label>
                                <input
                                    type="text"
                                    value={draft.jumlah_kabel_naik}
                                    onChange={(e) => setDraft((p) => ({ ...p, jumlah_kabel_naik: e.target.value }))}
                                    placeholder="mis. 2 Jurusan"
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-on-surface mb-1">Mutasi Trafo Lama</label>
                                <input
                                    type="text"
                                    value={draft.trafo_lama}
                                    onChange={(e) => setDraft((p) => ({ ...p, trafo_lama: e.target.value }))}
                                    placeholder="mis. 100 kVA"
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-on-surface mb-1">Mutasi Trafo Baru</label>
                                <input
                                    type="text"
                                    value={draft.trafo_baru}
                                    onChange={(e) => setDraft((p) => ({ ...p, trafo_baru: e.target.value }))}
                                    placeholder="mis. 250 kVA"
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-on-surface mb-1">Jumlah Kubikel LBS (Gardu Beton)</label>
                                <input
                                    type="text"
                                    value={draft.jumlah_kubikel_lbs}
                                    onChange={(e) => setDraft((p) => ({ ...p, jumlah_kubikel_lbs: e.target.value }))}
                                    placeholder="mis. 2 LBS + 1 PB"
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                />
                            </div>
                        </div>
                    )}

                    {(step === 3 || step === 4) && (
                        <div className="flex flex-col gap-4">
                            <GeotagMap
                                centerLat={Number(draft.latitude) || -6.3592}
                                centerLng={Number(draft.longitude) || 106.2481}
                                poles={draft.poles.map((p, idx) => ({
                                    id: p.id ?? `${p.network_type}-${idx + 1}`,
                                    name: p.name ?? `${p.network_type}-${idx + 1}`,
                                    network_type: p.network_type,
                                    std: p.std,
                                    lat: p.lat,
                                    lng: p.lng,
                                }))}
                                onSelectCoord={(lat, lng) => {
                                    if (step === 3) setNewTm((p) => ({ ...p, lat, lng }));
                                    else setNewTr((p) => ({ ...p, lat, lng }));
                                }}
                            />

                            {step === 3 ? (
                                <div className="p-4 rounded-xl bg-surface border border-outline-variant grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                                    <select
                                        value={newTm.pole_status}
                                        onChange={(e) => setNewTm((p) => ({ ...p, pole_status: e.target.value }))}
                                        className="px-2.5 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs"
                                    >
                                        <option value="Baru">Tiang Baru</option>
                                        <option value="Eksisting">Eksisting</option>
                                    </select>
                                    <select
                                        disabled={isNonLineConstruction('JTM', newTm.std)}
                                        value={newTm.pole_type}
                                        onChange={(e) => setNewTm((p) => ({ ...p, pole_type: e.target.value }))}
                                        className="px-2.5 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs disabled:opacity-50"
                                    >
                                        {(jtmRule?.tiang_list ?? ['12/200', '12/350']).map((t) => (
                                            <option key={t} value={t}>{t}</option>
                                        ))}
                                    </select>
                                    <select
                                        value={newTm.std}
                                        onChange={(e) => setNewTm((p) => ({ ...p, std: e.target.value }))}
                                        className="px-2.5 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs sm:col-span-2"
                                    >
                                        {(jtmRule?.konstruksi_list ?? ['TM - 1B']).map((k) => (
                                            <option key={k} value={k}>{k}</option>
                                        ))}
                                    </select>
                                    <input
                                        type="number"
                                        min={0}
                                        disabled={isNonLineConstruction('JTM', newTm.std)}
                                        value={isNonLineConstruction('JTM', newTm.std) ? 0 : newTm.conductor_length}
                                        onChange={(e) => setNewTm((p) => ({ ...p, conductor_length: Number(e.target.value) }))}
                                        placeholder="A3CS (m)"
                                        className="px-2.5 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs disabled:opacity-50"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => addPole('JTM')}
                                        className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        Tambah JTM
                                    </button>
                                </div>
                            ) : (
                                <div className="p-4 rounded-xl bg-surface border border-outline-variant grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                                    <select
                                        value={newTr.pole_status}
                                        onChange={(e) => setNewTr((p) => ({ ...p, pole_status: e.target.value }))}
                                        className="px-2.5 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs"
                                    >
                                        <option value="Baru">Tiang Baru</option>
                                        <option value="Eksisting">Eksisting</option>
                                    </select>
                                    <select
                                        disabled={isNonLineConstruction('JTR', newTr.std)}
                                        value={newTr.pole_type}
                                        onChange={(e) => setNewTr((p) => ({ ...p, pole_type: e.target.value }))}
                                        className="px-2.5 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs disabled:opacity-50"
                                    >
                                        {(jtrRule?.tiang_list ?? ['9/200', '9/350']).map((t) => (
                                            <option key={t} value={t}>{t}</option>
                                        ))}
                                    </select>
                                    <select
                                        value={newTr.std}
                                        onChange={(e) => setNewTr((p) => ({ ...p, std: e.target.value }))}
                                        className="px-2.5 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs sm:col-span-2"
                                    >
                                        {(jtrRule?.konstruksi_list ?? ['TR - 1B']).map((k) => (
                                            <option key={k} value={k}>{k}</option>
                                        ))}
                                    </select>
                                    <input
                                        type="number"
                                        min={0}
                                        disabled={isNonLineConstruction('JTR', newTr.std)}
                                        value={isNonLineConstruction('JTR', newTr.std) ? 0 : newTr.conductor_length}
                                        onChange={(e) => setNewTr((p) => ({ ...p, conductor_length: Number(e.target.value) }))}
                                        placeholder="LVTC (m)"
                                        className="px-2.5 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs disabled:opacity-50"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => addPole('JTR')}
                                        className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        Tambah JTR
                                    </button>
                                </div>
                            )}

                            <div className="border border-outline-variant rounded-lg overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead>
                                        <tr className="bg-surface-low border-b border-outline-variant">
                                            <th className="py-2 px-3">Jaringan</th>
                                            <th className="py-2 px-3">Status &amp; Tiang</th>
                                            <th className="py-2 px-3">Konstruksi</th>
                                            <th className="py-2 px-3 text-right">Konduktor</th>
                                            <th className="py-2 px-3 text-right">Hapus</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-outline-variant">
                                        {draft.poles.map((p, idx) => {
                                            if ((step === 3 && p.network_type !== 'JTM') || (step === 4 && p.network_type !== 'JTR')) {
                                                return null;
                                            }
                                            return (
                                                <tr key={idx}>
                                                    <td className="py-2 px-3 font-mono font-semibold text-primary">{p.network_type}</td>
                                                    <td className="py-2 px-3">{p.pole_status} {p.pole_type ? `• ${p.pole_type}` : '(Non-Jalur)'}</td>
                                                    <td className="py-2 px-3">{p.std}</td>
                                                    <td className="py-2 px-3 text-right font-mono">{p.conductor_length} m</td>
                                                    <td className="py-2 px-3 text-right">
                                                        <button type="button" onClick={() => removePoleAt(idx)} className="text-outline hover:text-primary">
                                                            <Trash2 className="w-3.5 h-3.5 inline" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {step === 5 && (
                        <div className="flex flex-col gap-5">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="p-4 rounded-xl bg-surface border border-outline-variant flex flex-col gap-1.5 text-xs">
                                    <span className="font-semibold text-primary uppercase">Ringkasan Pelanggan</span>
                                    <div className="text-sm font-bold text-on-surface">{computedCustomerName || '-'}</div>
                                    <div>Jenis: <strong>{jobType}</strong> • Daya: <strong>{draft.daya_baru || '-'}</strong> ({draft.tarif_baru || '-'})</div>
                                    <div>Lokasi: {computedLocation}</div>
                                    <div>Koordinat: <span className="font-mono">{draft.latitude}, {draft.longitude}</span></div>
                                </div>
                                <div className="p-4 rounded-xl bg-surface border border-outline-variant flex flex-col gap-1.5 text-xs">
                                    <span className="font-semibold text-primary uppercase">Ringkasan Teknis &amp; Paket Output</span>
                                    <div>ULP / Penyulang: <strong>{draft.ulp || '-'}</strong> / {draft.penyulang || '-'}</div>
                                    <div>Tiang JTM: <strong>{tmPoles.length}</strong> titik • Tiang JTR: <strong>{trPoles.length}</strong> titik</div>
                                    <div>Foto Lokasi: <strong>{draft.location_photos.length}</strong> berkas</div>
                                    <div className="flex flex-wrap gap-1.5 mt-1">
                                        {outputPackages.map((pkg) => (
                                            <span key={pkg} className="px-2 py-0.5 rounded-full bg-primary text-on-primary text-[11px] font-semibold">
                                                {pkg}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Modal Footer */}
                <footer className="px-6 py-4 bg-surface border-t border-outline-variant flex flex-wrap items-center justify-between gap-3">
                    <button
                        type="button"
                        disabled={step === 1}
                        onClick={() => setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4 | 5)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs font-semibold disabled:opacity-40"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Sebelumnya
                    </button>

                    <div className="flex items-center gap-2">
                        {step < 5 ? (
                            <button
                                type="button"
                                onClick={() => setStep((s) => Math.min(5, s + 1) as 1 | 2 | 3 | 4 | 5)}
                                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                            >
                                Lanjut Tahap {step + 1}
                                <ArrowRight className="w-4 h-4" />
                            </button>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    disabled={submitting || !computedCustomerName}
                                    onClick={() => handleSubmit(false)}
                                    className="px-4 py-2 rounded-lg border border-primary text-primary text-xs font-semibold hover:bg-primary-container disabled:opacity-50"
                                >
                                    Simpan sebagai Draf
                                </button>
                                <button
                                    type="button"
                                    disabled={submitting || !computedCustomerName}
                                    onClick={() => handleSubmit(true)}
                                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover disabled:opacity-50"
                                >
                                    <Send className="w-3.5 h-3.5" />
                                    Simpan &amp; Ajukan AP2T
                                </button>
                            </>
                        )}
                    </div>
                </footer>
            </div>
        </div>
    );
}

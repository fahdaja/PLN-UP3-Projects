import { router, usePage } from '@inertiajs/react';
import {
    Edit3,
    Eye,
    Lock,
    MapPin,
    Plus,
    Send,
    Trash2,
    Upload,
    Wifi,
    WifiOff,
    X,
} from 'lucide-react';
import { useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent } from 'react';
import { GeotagMap, type PoleMarker } from '@/Modules/Survey/Components/GeotagMap';
import {
    SurveyWizardModal,
    type SurveyWizardDraft,
    type WizardPole,
} from '@/Modules/Survey/Components/SurveyWizardModal';
import { lookupPowerSpec } from '@/Modules/Survey/lib/powerLimiterStandard';
import { PaginationBar, usePagination } from '@/Shared/Components/PaginationBar';
import { StatusBadge } from '@/Shared/Components/StatusBadge';
import { AppLayout } from '@/Shared/Layouts/AppLayout';
import type { SharedPageProps } from '@/types';

interface RabPackage {
    paket: string;
    subtotal_material: number;
    subtotal_jasa: number;
    total: number;
}

interface SurveyItem {
    id: string;
    customer_name: string;
    nama_dasar: string | null;
    jumlah_unit: number | null;
    daya_per_unit: string | null;
    idpel: string | null;
    job_type: string;
    status: string;
    location: string;
    kampung: string | null;
    desa: string | null;
    kecamatan: string | null;
    kabupaten: string | null;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
    officer_name: string | null;
    daya_lama: string | null;
    tarif_lama: string | null;
    daya_baru: string | null;
    tarif_baru: string | null;
    daya: string | null;
    tarif: string | null;
    ulp: string | null;
    penyulang: string | null;
    gardu_induk: string | null;
    gardu: string | null;
    perluasan_jtm: string | null;
    tipe_gardu: string | null;
    kapasitas_trafo: string | null;
    jumlah_kabel_naik: string | null;
    perluasan_jtr: string | null;
    trafo_lama: string | null;
    trafo_baru: string | null;
    jenis_pekerjaan_gardu: string | null;
    jumlah_kubikel_lbs: string | null;
    revisi_reason: string | null;
    location_photos: string[];
    poles: (PoleMarker & {
        pole_status: string | null;
        pole_type: string | null;
        conductor_length: number | null;
        qty: number;
        a3cs: string | null;
        lv_twisted: string | null;
        note: string;
    })[];
    lock: { editable: boolean; reason: string | null };
    rab: { packages: Record<string, RabPackage>; grand_total: number };
}

interface SurveyPageProps {
    surveys: SurveyItem[];
    ulps: { id: string; name: string }[];
    penyulangs: { id: string; name: string; gardu_induk: string | null; ulp: string | null }[];
    constructionRules: { network: string; tiang_list: string[]; konstruksi_list: string[] }[];
}

const subscribeOnline = (cb: () => void) => {
    window.addEventListener('online', cb);
    window.addEventListener('offline', cb);
    return () => {
        window.removeEventListener('online', cb);
        window.removeEventListener('offline', cb);
    };
};

const fmtRp = (v: number): string =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(v);

export default function SurveyIndex({ surveys, ulps, penyulangs, constructionRules }: SurveyPageProps) {
    const { props } = usePage<SharedPageProps>();
    const isOnline = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);

    const [search, setSearch] = useState('');
    const [detailId, setDetailId] = useState<string | null>(null);
    const [wizardDraft, setWizardDraft] = useState<SurveyWizardDraft | null>(null);
    const importRef = useRef<HTMLInputElement | null>(null);

    const selected = detailId ? surveys.find((s) => s.id === detailId) ?? null : null;

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return surveys.filter(
            (s) =>
                !q ||
                s.id.toLowerCase().includes(q) ||
                s.customer_name.toLowerCase().includes(q) ||
                s.location.toLowerCase().includes(q)
        );
    }, [surveys, search]);

    const surveyPager = usePagination(filtered, 10);

    const openNewWizard = () => {
        setWizardDraft({
            nama_dasar: '',
            jumlah_unit: '',
            daya_per_unit: '1.300 VA',
            idpel: '',
            officer_name: props.auth.user?.name ?? '',
            daya_lama: '',
            tarif_lama: '',
            daya_baru: '197.000 VA',
            tarif_baru: 'I-2',
            kampung: '',
            desa: '',
            kecamatan: '',
            kabupaten: 'Kabupaten Lebak',
            address: '',
            latitude: '-6.3592',
            longitude: '106.2481',
            ulp: ulps[0]?.name ?? 'ULP Rangkasbitung',
            penyulang: penyulangs[0]?.name ?? '',
            gardu_induk: penyulangs[0]?.gardu_induk ?? '',
            gardu: '',
            perluasan_jtm: 'TIDAK',
            tipe_gardu: '',
            kapasitas_trafo: '',
            jumlah_kabel_naik: '',
            perluasan_jtr: 'TIDAK',
            trafo_lama: '',
            trafo_baru: '',
            jenis_pekerjaan_gardu: '',
            jumlah_kubikel_lbs: '',
            location_photos: [],
            poles: [],
        });
    };

    const openEditWizard = (s: SurveyItem) => {
        const poles: WizardPole[] = s.poles.map((p) => ({
            id: p.id,
            name: p.name,
            network_type: (p.network_type === 'JTR' ? 'JTR' : 'JTM') as 'JTM' | 'JTR',
            pole_status: p.pole_status ?? 'Baru',
            pole_type: p.pole_type ?? '',
            std: p.std,
            a3cs: p.a3cs ?? undefined,
            lv_twisted: p.lv_twisted ?? undefined,
            conductor_length: p.conductor_length ?? 0,
            qty: p.qty ?? 1,
            lat: p.lat,
            lng: p.lng,
            note: p.note ?? '',
        }));

        setWizardDraft({
            id: s.id,
            nama_dasar: s.nama_dasar ?? s.customer_name,
            jumlah_unit: s.jumlah_unit ? String(s.jumlah_unit) : '',
            daya_per_unit: s.daya_per_unit ?? '',
            idpel: s.idpel ?? '',
            officer_name: s.officer_name ?? props.auth.user?.name ?? '',
            daya_lama: s.daya_lama ?? '',
            tarif_lama: s.tarif_lama ?? '',
            daya_baru: s.daya_baru ?? s.daya ?? '',
            tarif_baru: s.tarif_baru ?? s.tarif ?? '',
            kampung: s.kampung ?? '',
            desa: s.desa ?? '',
            kecamatan: s.kecamatan ?? '',
            kabupaten: s.kabupaten ?? 'Kabupaten Lebak',
            address: s.address ?? '',
            latitude: String(s.latitude ?? -6.3592),
            longitude: String(s.longitude ?? 106.2481),
            ulp: s.ulp ?? ulps[0]?.name ?? '',
            penyulang: s.penyulang ?? '',
            gardu_induk: s.gardu_induk ?? '',
            gardu: s.gardu ?? '',
            perluasan_jtm: s.perluasan_jtm ?? 'TIDAK',
            tipe_gardu: s.tipe_gardu ?? '',
            kapasitas_trafo: s.kapasitas_trafo ?? '',
            jumlah_kabel_naik: s.jumlah_kabel_naik ?? '',
            perluasan_jtr: s.perluasan_jtr ?? 'TIDAK',
            trafo_lama: s.trafo_lama ?? '',
            trafo_baru: s.trafo_baru ?? '',
            jenis_pekerjaan_gardu: s.jenis_pekerjaan_gardu ?? '',
            jumlah_kubikel_lbs: s.jumlah_kubikel_lbs ?? '',
            location_photos: s.location_photos ?? [],
            poles,
        });
    };

    const handleImportDraftJson = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const parsed = JSON.parse(String(reader.result)) as SurveyWizardDraft;
                setWizardDraft({ ...parsed, id: undefined });
            } catch {
                window.alert('Format file JSON draf survey tidak valid.');
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    const selectedPowerSpec = lookupPowerSpec(selected?.daya_baru ?? selected?.daya);

    return (
        <AppLayout
            title="Survey Pelanggan"
            subtitle="Pendataan teknis pelanggan, titik tiang jaringan pada peta, dan estimasi RAB otomatis"
            moduleName="Survey"
            searchPlaceholder="Cari ID survey, pelanggan, lokasi..."
            searchValue={search}
            onSearchChange={setSearch}
            headerActions={
                <div className="flex items-center gap-2">
                    <span
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold ${
                            isOnline
                                ? 'bg-surface-lowest border-outline-variant text-primary'
                                : 'bg-status-alert-bg border-status-alert-bg text-status-alert-text'
                        }`}
                    >
                        {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                        {isOnline ? 'Online' : 'Offline'}
                    </span>

                    <button
                        type="button"
                        onClick={() => importRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-lowest border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-low"
                    >
                        <Upload className="w-3.5 h-3.5 text-primary" />
                        Impor Draf JSON
                    </button>
                    <input ref={importRef} type="file" accept=".json" onChange={handleImportDraftJson} className="hidden" />

                    <button
                        type="button"
                        onClick={openNewWizard}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Survey Baru</span>
                    </button>
                </div>
            }
        >
            <section className="flex flex-col gap-6">
                {/* Specialist Data Table: Daftar Berkas Survey */}
                <article className="bg-surface-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                        <h2 className="font-headline text-base font-semibold text-on-surface">
                            Daftar Berkas Survey ({filtered.length})
                        </h2>
                        <span className="text-xs text-on-surface-variant">Klik baris untuk melihat peta geotagging &amp; rincian RAB</span>
                    </div>
                    <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-surface-low border-b border-outline-variant">
                                    <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">ID Survey</th>
                                    <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Nama Pelanggan</th>
                                    <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Jenis Pekerjaan</th>
                                    <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">ULP</th>
                                    <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Penyulang</th>
                                    <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Daya Baru</th>
                                    <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Tarif</th>
                                    <th className="py-2.5 px-3 font-semibold text-on-surface-variant text-center whitespace-nowrap">Tiang</th>
                                    <th className="py-2.5 px-3 font-semibold text-on-surface-variant text-right whitespace-nowrap">Estimasi RAB</th>
                                    <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Status</th>
                                    <th className="py-2.5 px-3 font-semibold text-on-surface-variant text-right whitespace-nowrap">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant">
                                {surveyPager.paginatedItems.map((s) => (
                                    <tr
                                        key={s.id}
                                        onClick={() => setDetailId(s.id)}
                                        className="cursor-pointer transition-colors hover:bg-surface-low"
                                    >
                                        <td className="py-2.5 px-3 font-mono font-semibold text-primary whitespace-nowrap">{s.id}</td>
                                        <td className="py-2.5 px-3 font-semibold text-on-surface whitespace-nowrap">
                                            {s.customer_name}
                                            {s.revisi_reason && (
                                                <span className="ml-2 text-[10px] font-medium text-rose-700">(Revisi)</span>
                                            )}
                                        </td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            <StatusBadge label={s.job_type} />
                                        </td>
                                        <td className="py-2.5 px-3 text-on-surface-variant whitespace-nowrap">{s.ulp ?? '-'}</td>
                                        <td className="py-2.5 px-3 font-mono text-on-surface-variant whitespace-nowrap">{s.penyulang ?? '-'}</td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            <StatusBadge label={s.daya_baru ?? s.daya ?? '-'} tone="cyan" />
                                        </td>
                                        <td className="py-2.5 px-3 font-mono font-semibold text-on-surface whitespace-nowrap">
                                            {s.tarif_baru ?? s.tarif ?? '-'}
                                        </td>
                                        <td className="py-2.5 px-3 text-center font-mono font-semibold text-on-surface whitespace-nowrap">
                                            {s.poles.length}
                                        </td>
                                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-primary whitespace-nowrap">
                                            {fmtRp(s.rab.grand_total)}
                                        </td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            <StatusBadge label={s.status} dot />
                                        </td>
                                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setDetailId(s.id);
                                                }}
                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-low border border-outline-variant text-primary font-semibold hover:bg-primary-container"
                                            >
                                                <Eye className="w-3.5 h-3.5" />
                                                Detail
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <PaginationBar
                        page={surveyPager.page}
                        pageSize={surveyPager.pageSize}
                        totalItems={surveyPager.totalItems}
                        totalPages={surveyPager.totalPages}
                        startIndex={surveyPager.startIndex}
                        endIndex={surveyPager.endIndex}
                        onPageChange={surveyPager.setPage}
                        onPageSizeChange={surveyPager.setPageSize}
                    />
                </article>
            </section>

            {/* Wide Detail Modal: Ringkasan Survey & Geotagging */}
            {selected && (
                <div className="fixed inset-0 z-40 bg-on-surface/50 overflow-y-auto p-3 sm:p-5 flex items-start justify-center">
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-4xl my-4 shadow-xl overflow-hidden"
                    >
                        <header className="bg-primary text-on-primary px-6 py-4 flex flex-wrap items-start justify-between gap-4">
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-xs text-on-primary/80">{selected.id}</span>
                                    <StatusBadge label={selected.job_type} />
                                </div>
                                <h2 className="font-headline text-lg font-bold leading-snug mt-1">
                                    {selected.customer_name}
                                </h2>
                                <p className="text-xs text-on-primary/80 mt-0.5">
                                    {selected.location} • {selected.ulp ?? '-'} • Penyulang {selected.penyulang ?? '-'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDetailId(null)}
                                aria-label="Tutup detail survey"
                                className="p-1.5 rounded-lg text-on-primary/80 hover:text-on-primary hover:bg-on-primary/15"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </header>

                        <div className="p-6 flex flex-col gap-5">
                            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant">
                                <StatusBadge label={selected.status} dot />
                                <div className="flex flex-wrap items-center gap-2">
                                    {selected.lock.editable ? (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setDetailId(null);
                                                    openEditWizard(selected);
                                                }}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-low border border-outline-variant text-xs font-semibold text-primary hover:bg-primary-container"
                                            >
                                                <Edit3 className="w-3.5 h-3.5" />
                                                Edit 5 Tahap
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (window.confirm(`Ajukan ${selected.id} ke antrean AP2T?`)) {
                                                        router.post(`/survey/${selected.id}/submit-ap2t`, {}, { preserveScroll: true, onSuccess: () => setDetailId(null) });
                                                    }
                                                }}
                                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                                            >
                                                <Send className="w-3.5 h-3.5" />
                                                Ajukan AP2T
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (window.confirm(`Hapus draf survey ${selected.id}?`)) {
                                                        router.delete(`/survey/${selected.id}`, { preserveScroll: true, onSuccess: () => setDetailId(null) });
                                                    }
                                                }}
                                                className="p-1.5 rounded-lg text-outline hover:text-rose-700 hover:bg-rose-50"
                                                aria-label="Hapus survey"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-low border border-outline-variant text-xs font-medium text-on-surface-variant">
                                            <Lock className="w-3.5 h-3.5 text-primary" />
                                            Terkunci
                                        </span>
                                    )}
                                </div>
                            </div>

                            {selectedPowerSpec && (
                                <div className="px-4 py-2.5 rounded-lg bg-surface border border-outline-variant text-xs text-on-surface flex flex-wrap gap-x-4 gap-y-1">
                                    <span><strong>Daya:</strong> {selectedPowerSpec.dayaLabel}</span>
                                    <span><strong>Pembatas:</strong> {selectedPowerSpec.breakerLabel}</span>
                                    <span><strong>Meter:</strong> {selectedPowerSpec.kwhMeter}</span>
                                    {selectedPowerSpec.ctRatio && <span><strong>CT:</strong> {selectedPowerSpec.ctRatio}</span>}
                                </div>
                            )}

                            <div className="flex flex-col gap-2">
                                <span className="text-xs font-semibold uppercase tracking-wider text-outline flex items-center gap-1.5">
                                    <MapPin className="w-3.5 h-3.5 text-primary" />
                                    Peta Geotagging Tiang ({selected.poles.length} titik)
                                </span>
                                <GeotagMap
                                    centerLat={selected.latitude ?? -6.3592}
                                    centerLng={selected.longitude ?? 106.2481}
                                    poles={selected.poles}
                                />
                            </div>

                            {selected.location_photos && selected.location_photos.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {selected.location_photos.map((url, idx) => (
                                        <img
                                            key={idx}
                                            src={url}
                                            alt={`Foto lokasi ${idx + 1}`}
                                            className="w-20 h-20 rounded-lg object-cover border border-outline-variant"
                                        />
                                    ))}
                                </div>
                            )}

                            <div className="pt-4 border-t border-outline-variant flex flex-col gap-3">
                                <div className="flex items-center justify-between">
                                    <h3 className="font-headline text-base font-semibold text-on-surface">
                                        Estimasi RAB Otomatis per Paket
                                    </h3>
                                    <span className="font-mono text-base font-bold text-primary">
                                        {fmtRp(selected.rab.grand_total)}
                                    </span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    {Object.values(selected.rab.packages).map((pkg) => (
                                        <div key={pkg.paket} className="p-3.5 rounded-lg bg-surface border border-outline-variant">
                                            <div className="text-xs font-semibold text-primary">{pkg.paket}</div>
                                            <div className="font-mono text-sm font-bold text-on-surface mt-1">
                                                {fmtRp(pkg.total)}
                                            </div>
                                            <div className="text-[11px] text-on-surface-variant mt-1">
                                                Mat: {fmtRp(pkg.subtotal_material)} • Jasa: {fmtRp(pkg.subtotal_jasa)}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {wizardDraft && (
                <SurveyWizardModal
                    initialDraft={wizardDraft}
                    ulps={ulps}
                    penyulangs={penyulangs}
                    constructionRules={constructionRules}
                    onClose={() => setWizardDraft(null)}
                />
            )}
        </AppLayout>
    );
}

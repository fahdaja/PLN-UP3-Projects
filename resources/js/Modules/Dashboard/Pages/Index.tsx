import { Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    CheckCircle2,
    ClipboardCheck,
    ClipboardList,
    Clock,
    Compass,
    Database,
    FileCheck2,
    FileSpreadsheet,
    HardHat,
    Lock,
    Package,
    PackageCheck,
    Plus,
    RotateCcw,
    ShieldCheck,
    Truck,
    Zap,
} from 'lucide-react';
import { useMemo, useState, type ComponentType } from 'react';
import { KpiCard } from '@/Shared/Components/KpiCard';
import { StatusBadge, type BadgeTone } from '@/Shared/Components/StatusBadge';
import { AppLayout } from '@/Shared/Layouts/AppLayout';
import type { SharedPageProps } from '@/types';

interface StockCategoryStat {
    category: string;
    sisa: number;
    alokasi: number;
    items: number;
}

interface CriticalStockItem {
    code: string;
    name: string;
    category: string;
    qtyFisik: number;
    qtyAlokasi: number;
    qtySisa: number;
    unit: string;
    status: string;
}

interface ActiveWorkOrderItem {
    id: string;
    noWorkOrder: string;
    customerName: string;
    category: string;
    vendor: string;
    progress: number;
    status: string;
    approvalStatus: string;
    ulp: string;
}

interface AuditItem {
    seq: number;
    time: string;
    user: string;
    activity: string;
    object: string;
    source: string;
}

interface RoleKpiCard {
    label: string;
    value: number;
    hint: string;
    tone: BadgeTone;
    href: string;
}

interface RoleActionQueueItem {
    id: string;
    title: string;
    subtitle: string;
    meta: string;
    badge: string;
    href: string;
}

interface RoleWorkspace {
    role: string;
    title: string;
    subtitle: string;
    primaryAction: { label: string; href: string };
    showStockWidgets: boolean;
    showActiveWoWidget: boolean;
    showSystemHealthWidget: boolean;
    kpis: RoleKpiCard[];
    actionQueue: {
        title: string;
        emptyMessage: string;
        ctaLabel: string;
        ctaHref: string;
        items: RoleActionQueueItem[];
    };
}

interface DashboardProps {
    summary: {
        kpis: {
            totalSurveys: number;
            activeDaftung: number;
            totalWorkOrders: number;
            pendingApprovalWo: number;
            activeWorkOrders: number;
            criticalStocks: number;
        };
        stockChart: StockCategoryStat[];
        criticalStocks: CriticalStockItem[];
        activeWorkOrders: ActiveWorkOrderItem[];
        recentAudits: AuditItem[];
        parameterHealth: {
            vendorsActive: number;
            contractsActive: number;
            supervisorsActive: number;
            ulpsActive: number;
            penyulangsActive: number;
            constructionRules: number;
            totalStocks: number;
        };
    };
    roleWorkspace: RoleWorkspace;
}

function resolveDashboardKpiIcon(label: string): ComponentType<{ className?: string }> {
    const u = label.toUpperCase();
    if (u.includes('SURVEY') || u.includes('DRAF')) return Compass;
    if (u.includes('REVISI') || u.includes('DIKEMBALIKAN') || u.includes('DITOLAK')) return RotateCcw;
    if (u.includes('AP2T')) return ShieldCheck;
    if (u.includes('DAFTUNG') || u.includes('DAFTAR TUNGGU')) return FileCheck2;
    if (u.includes('NIDI') || u.includes('SLO')) return AlertTriangle;
    if (u.includes('TTD') || u.includes('ASMAN') || u.includes('MENUNGGU')) return Clock;
    if (u.includes('DISetujui'.toUpperCase()) || u.includes('SELESAI') || u.includes('VERIFIED')) return CheckCircle2;
    if (u.includes('KONSTRUKSI') || u.includes('PENGAWAS')) return HardHat;
    if (u.includes('RESERVASI')) return Package;
    if (u.includes('GI') || u.includes('SJ') || u.includes('AMBIL')) return Truck;
    if (u.includes('RETUR')) return PackageCheck;
    if (u.includes('CLOSEOUT') || u.includes('LOCK')) return Lock;
    if (u.includes('SWEEPING')) return FileSpreadsheet;
    if (u.includes('WO')) return ClipboardCheck;
    if (u.includes('TOTAL')) return ClipboardList;
    return Zap;
}

export default function DashboardIndex({ summary, roleWorkspace }: DashboardProps) {
    const { props } = usePage<SharedPageProps>();
    const permissions = props.auth.permissions ?? {};
    const [search, setSearch] = useState('');
    const [chartMode, setChartMode] = useState<'items' | 'ratio'>('ratio');
    const [woFilter, setWoFilter] = useState<'all' | 'konstruksi' | 'pending'>('all');

    const filteredWorkOrders = useMemo(() => {
        const q = search.trim().toLowerCase();
        return summary.activeWorkOrders.filter((wo) => {
            if (woFilter === 'konstruksi' && wo.status.toLowerCase() !== 'konstruksi') {
                return false;
            }
            if (woFilter === 'pending' && wo.approvalStatus !== 'PENDING') {
                return false;
            }
            if (!q) return true;
            return (
                wo.noWorkOrder.toLowerCase().includes(q) ||
                wo.customerName.toLowerCase().includes(q) ||
                wo.vendor.toLowerCase().includes(q)
            );
        });
    }, [summary.activeWorkOrders, search, woFilter]);

    const maxChartVal = useMemo(() => {
        if (summary.stockChart.length === 0) return 1;
        if (chartMode === 'items') {
            return Math.max(...summary.stockChart.map((c) => c.items), 1);
        }
        return 100;
    }, [summary.stockChart, chartMode]);

    return (
        <AppLayout
            title={roleWorkspace.title}
            subtitle={roleWorkspace.subtitle}
            moduleName="Dashboard"
            searchValue={search}
            onSearchChange={setSearch}
            headerActions={
                <Link
                    href={roleWorkspace.primaryAction.href}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover transition-colors"
                >
                    <Plus className="w-4 h-4" />
                    <span>{roleWorkspace.primaryAction.label}</span>
                </Link>
            }
        >
            <div className="flex flex-col gap-6">
                {/* Role-Specific Specialist KPI Cards with Unique Icons */}
                <section
                    aria-label={`Metrik khusus role ${roleWorkspace.role}`}
                    className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch"
                >
                    {roleWorkspace.kpis.map((card) => (
                        <KpiCard
                            key={card.label}
                            label={card.label}
                            value={card.value}
                            hint={card.hint}
                            tone={card.tone}
                            icon={resolveDashboardKpiIcon(card.label)}
                            href={card.href}
                        />
                    ))}
                </section>

                {/* Role-Specific Action Queue ("Tugas Menunggu Tindakan Anda") */}
                <section className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                    <header className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="font-headline text-base font-semibold text-on-surface">
                                {roleWorkspace.actionQueue.title}
                            </h2>
                            <p className="text-xs text-on-surface-variant">
                                Antrean prioritas khusus untuk peran <strong>{roleWorkspace.role}</strong>
                            </p>
                        </div>
                        <Link
                            href={roleWorkspace.actionQueue.ctaHref}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary-container text-primary text-xs font-semibold hover:bg-secondary-container transition-colors"
                        >
                            <span>{roleWorkspace.actionQueue.ctaLabel}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                    </header>

                    {roleWorkspace.actionQueue.items.length === 0 ? (
                        <div className="p-6 rounded-lg bg-surface border border-outline-variant text-center text-xs text-on-surface-variant">
                            {roleWorkspace.actionQueue.emptyMessage}
                        </div>
                    ) : (
                        <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                    <tr className="bg-surface-low border-b border-outline-variant text-on-surface-variant">
                                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Nomor / ID</th>
                                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Pelanggan / Objek</th>
                                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Detail</th>
                                        <th className="py-2.5 px-3 font-semibold">Keterangan</th>
                                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Status</th>
                                        <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Tindak Lanjut</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-outline-variant">
                                    {roleWorkspace.actionQueue.items.map((item) => (
                                        <tr key={`${item.id}-${item.title}`} className="hover:bg-surface-low/60">
                                            <td className="py-2.5 px-3 font-mono font-semibold text-primary whitespace-nowrap">{item.id}</td>
                                            <td className="py-2.5 px-3 font-semibold text-on-surface whitespace-nowrap">{item.title}</td>
                                            <td className="py-2.5 px-3 text-on-surface-variant whitespace-nowrap">{item.subtitle}</td>
                                            <td className="py-2.5 px-3 text-on-surface-variant">{item.meta}</td>
                                            <td className="py-2.5 px-3 whitespace-nowrap">
                                                <StatusBadge label={item.badge} dot />
                                            </td>
                                            <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                                <Link
                                                    href={item.href}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary text-on-primary font-semibold hover:bg-primary-hover"
                                                >
                                                    Proses
                                                    <ArrowRight className="w-3 h-3" />
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {/* Stock Allocation Chart + Critical Material Alerts (ONLY Super Admin & Admin Gudang) */}
                {roleWorkspace.showStockWidgets && (
                    <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
                    <article className="xl:col-span-8 bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col justify-between gap-5">
                        <header className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex flex-col gap-1">
                                <h2 className="font-headline text-lg font-semibold text-on-surface">
                                    Ketersediaan Stok Gudang vs Alokasi
                                </h2>
                                <p className="text-xs text-on-surface-variant">
                                    Distribusi material utama UP3 Banten Selatan berdasarkan kategori
                                </p>
                            </div>

                            <div
                                className="flex items-center gap-1 bg-surface-low p-1 rounded-lg border border-outline-variant"
                                role="tablist"
                            >
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={chartMode === 'ratio'}
                                    onClick={() => setChartMode('ratio')}
                                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                                        chartMode === 'ratio'
                                            ? 'bg-surface-lowest text-primary shadow-xs'
                                            : 'text-on-surface-variant hover:text-on-surface'
                                    }`}
                                >
                                    Rasio Sisa (%)
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={chartMode === 'items'}
                                    onClick={() => setChartMode('items')}
                                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                                        chartMode === 'items'
                                            ? 'bg-surface-lowest text-primary shadow-xs'
                                            : 'text-on-surface-variant hover:text-on-surface'
                                    }`}
                                >
                                    Jumlah SKU
                                </button>
                            </div>
                        </header>

                        <div className="flex flex-wrap items-center gap-6">
                            <div className="flex items-center gap-2">
                                <span className="w-3 h-3 rounded-xs bg-primary inline-block" />
                                <span className="text-xs font-medium text-on-surface">
                                    {chartMode === 'ratio' ? 'Stok Sisa Tersedia (%)' : 'Total SKU Aktif'}
                                </span>
                            </div>
                            {chartMode === 'ratio' && (
                                <div className="flex items-center gap-2">
                                    <span className="w-3 h-3 rounded-xs bg-accent-soft inline-block" />
                                    <span className="text-xs font-medium text-on-surface">
                                        Stok Teralokasi WO (%)
                                    </span>
                                </div>
                            )}
                        </div>

                        <div className="w-full pt-2">
                            <div className="grid grid-cols-7 gap-3 items-end h-52 border-b border-outline-variant pb-3">
                                {summary.stockChart.map((cat) => {
                                    const total = Math.max(cat.sisa + cat.alokasi, 1);
                                    const sisaPct = Math.round((cat.sisa / total) * 100);
                                    const alokasiPct = Math.round((cat.alokasi / total) * 100);
                                    const itemHeight = Math.max(
                                        Math.round((cat.items / maxChartVal) * 100),
                                        14
                                    );

                                    return (
                                        <div
                                            key={cat.category}
                                            className="flex items-end justify-center gap-1.5 h-full"
                                        >
                                            {chartMode === 'ratio' ? (
                                                <>
                                                    <div
                                                        title={`${cat.category} — Sisa: ${sisaPct}%`}
                                                        style={{ height: `${Math.max(sisaPct, 10)}%` }}
                                                        className="w-5 sm:w-7 rounded-t-md bg-primary transition-all duration-200"
                                                    />
                                                    <div
                                                        title={`${cat.category} — Alokasi: ${alokasiPct}%`}
                                                        style={{ height: `${Math.max(alokasiPct, 8)}%` }}
                                                        className="w-5 sm:w-7 rounded-t-md bg-accent-soft transition-all duration-200"
                                                    />
                                                </>
                                            ) : (
                                                <div
                                                    title={`${cat.category}: ${cat.items} item`}
                                                    style={{ height: `${itemHeight}%` }}
                                                    className="w-8 sm:w-10 rounded-t-md bg-primary flex items-start justify-center pt-1.5 text-[11px] font-mono text-on-primary font-semibold"
                                                >
                                                    {cat.items}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="grid grid-cols-7 gap-3 pt-2.5 text-center">
                                {summary.stockChart.map((cat) => (
                                    <span
                                        key={cat.category}
                                        className="text-xs font-medium text-on-surface-variant truncate"
                                    >
                                        {cat.category}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </article>

                    {/* Critical Stock Alerts Panel (4 cols) */}
                    <article className="xl:col-span-4 bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col justify-between gap-4">
                        <header className="flex items-center justify-between gap-2">
                            <div className="flex flex-col">
                                <h2 className="font-headline text-lg font-semibold text-on-surface">
                                    Stok Kritis &amp; Menipis
                                </h2>
                                <p className="text-xs text-on-surface-variant">
                                    {summary.criticalStocks.length} material butuh tindak lanjut logistik
                                </p>
                            </div>
                            <AlertTriangle className="w-5 h-5 text-primary shrink-0" />
                        </header>

                        <ul className="flex flex-col divide-y divide-outline-variant">
                            {summary.criticalStocks.map((item) => (
                                <li
                                    key={item.code}
                                    className="py-3 flex items-center justify-between gap-3"
                                >
                                    <div className="flex flex-col min-w-0">
                                        <span className="text-sm font-semibold text-on-surface truncate">
                                            {item.name}
                                        </span>
                                        <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                                            {item.code} • Sisa {item.qtySisa} / {item.qtyFisik} {item.unit}
                                        </span>
                                    </div>
                                    <span
                                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${
                                            item.status === 'Kritis'
                                                ? 'bg-status-alert-bg text-status-alert-text'
                                                : 'bg-primary-container text-primary'
                                        }`}
                                    >
                                        {item.status}
                                    </span>
                                </li>
                            ))}
                            {summary.criticalStocks.length === 0 && (
                                <li className="py-6 text-center text-sm text-on-surface-variant">
                                    Seluruh stok material dalam kondisi Aman.
                                </li>
                            )}
                        </ul>

                        {permissions['stok-gudang'] && (
                            <Link
                                href="/stok-gudang"
                                className="inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-lg bg-surface-low border border-outline-variant text-xs font-semibold text-primary hover:bg-primary-container transition-colors"
                            >
                                <span>Buka Modul Stok Gudang</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                        )}
                    </article>
                </section>
                )}

                {/* Active Work Orders (Super Admin & Approval) + Parameter Health & Recent Audit (ONLY Super Admin) */}
                {(roleWorkspace.showActiveWoWidget || roleWorkspace.showSystemHealthWidget) && (
                <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
                    {roleWorkspace.showActiveWoWidget && (
                    <article className={`${roleWorkspace.showSystemHealthWidget ? 'xl:col-span-7' : 'xl:col-span-12'} bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4`}>
                        <header className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="font-headline text-lg font-semibold text-on-surface">
                                    Work Order Aktif
                                </h2>
                                <p className="text-xs text-on-surface-variant">
                                    Pantauan progres konstruksi &amp; status persetujuan sesuai cakupan role
                                </p>
                            </div>

                            <div className="flex items-center gap-1.5" role="tablist">
                                {(
                                    [
                                        { id: 'all', label: 'Semua' },
                                        { id: 'konstruksi', label: 'Konstruksi' },
                                        { id: 'pending', label: 'Pending' },
                                    ] as const
                                ).map((tab) => (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={woFilter === tab.id}
                                        onClick={() => setWoFilter(tab.id)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                            woFilter === tab.id
                                                ? 'bg-primary text-on-primary'
                                                : 'bg-surface-low text-on-surface-variant hover:text-on-surface'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>
                        </header>

                        <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-outline-variant bg-surface-low">
                                        <th className="py-2.5 px-4 text-xs font-semibold text-on-surface-variant">
                                            No. WO
                                        </th>
                                        <th className="py-2.5 px-4 text-xs font-semibold text-on-surface-variant">
                                            Pelanggan &amp; Vendor
                                        </th>
                                        <th className="py-2.5 px-4 text-xs font-semibold text-on-surface-variant">
                                            Progres
                                        </th>
                                        <th className="py-2.5 px-4 text-xs font-semibold text-on-surface-variant">
                                            Status
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-outline-variant">
                                    {filteredWorkOrders.map((wo) => (
                                        <tr
                                            key={wo.id}
                                            className="hover:bg-surface-low/60 transition-colors"
                                        >
                                            <td className="py-3 px-4 font-mono text-xs text-primary font-medium whitespace-nowrap">
                                                {wo.noWorkOrder}
                                                <div className="text-[11px] font-body text-on-surface-variant">
                                                    {wo.category} • {wo.ulp}
                                                </div>
                                            </td>
                                            <td className="py-3 px-4 text-sm text-on-surface">
                                                <div className="font-semibold">{wo.customerName}</div>
                                                <div className="text-xs text-on-surface-variant">
                                                    {wo.vendor}
                                                </div>
                                            </td>
                                            <td className="py-3 px-4 min-w-28">
                                                <div className="flex items-center gap-2">
                                                    <div className="flex-1 h-2 bg-surface-container rounded-full overflow-hidden">
                                                        <div
                                                            style={{ width: `${Math.min(wo.progress, 100)}%` }}
                                                            className="h-full bg-primary rounded-full"
                                                        />
                                                    </div>
                                                    <span className="font-mono text-xs tabular-nums text-on-surface">
                                                        {wo.progress}%
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-3 px-4 whitespace-nowrap">
                                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-primary-container text-primary">
                                                    {wo.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                    {filteredWorkOrders.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={4}
                                                className="py-8 text-center text-sm text-on-surface-variant"
                                            >
                                                Tidak ada Work Order yang cocok dengan filter saat ini.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </article>
                    )}

                    {/* Parameter Health & Recent Audit (ONLY Super Admin) */}
                    {roleWorkspace.showSystemHealthWidget && (
                    <article className="xl:col-span-5 bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col justify-between gap-5">
                        <div className="flex flex-col gap-3">
                            <header className="flex items-center justify-between">
                                <div>
                                    <h2 className="font-headline text-lg font-semibold text-on-surface">
                                        Kesiapan Parameter &amp; Master Data
                                    </h2>
                                    <p className="text-xs text-on-surface-variant">
                                        Validitas referensi KHS, vendor, pengawas, dan jaringan
                                    </p>
                                </div>
                                <Database className="w-5 h-5 text-primary" />
                            </header>

                            <div className="grid grid-cols-2 gap-2.5">
                                {[
                                    { label: 'Vendor Aktif', value: summary.parameterHealth.vendorsActive },
                                    { label: 'Kontrak KHS Aktif', value: summary.parameterHealth.contractsActive },
                                    { label: 'Pengawas Aktif', value: summary.parameterHealth.supervisorsActive },
                                    { label: 'ULP / Penyulang', value: `${summary.parameterHealth.ulpsActive} / ${summary.parameterHealth.penyulangsActive}` },
                                ].map((item) => (
                                    <div
                                        key={item.label}
                                        className="p-3 rounded-lg bg-surface border border-outline-variant flex items-center justify-between"
                                    >
                                        <span className="text-xs text-on-surface-variant">{item.label}</span>
                                        <span className="font-mono text-sm font-semibold text-primary tabular-nums">
                                            {item.value}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="pt-4 border-t border-outline-variant flex flex-col gap-2.5">
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-outline">
                                Aktivitas Sistem Terbaru
                            </h3>
                            <ul className="flex flex-col divide-y divide-outline-variant">
                                {summary.recentAudits.slice(0, 3).map((audit) => (
                                    <li key={audit.seq} className="py-2.5 flex items-start gap-2.5">
                                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                                        <div className="min-w-0 flex-1">
                                            <p className="text-xs font-medium text-on-surface leading-snug">
                                                {audit.activity}
                                            </p>
                                            <p className="text-[11px] text-on-surface-variant mt-0.5">
                                                {audit.user} • {audit.time}
                                            </p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </article>
                    )}
                </section>
                )}
            </div>
        </AppLayout>
    );
}

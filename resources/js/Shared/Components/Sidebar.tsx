import { Link, router, usePage } from '@inertiajs/react';
import {
    Activity,
    Building2,
    CheckCircle2,
    ChevronDown,
    ClipboardCheck,
    ClipboardList,
    Compass,
    Database,
    FileCheck2,
    FileSpreadsheet,
    HardHat,
    LayoutDashboard,
    LogOut,
    Package,
    PackageCheck,
    Settings,
    ShieldCheck,
    Truck,
    Warehouse,
    X,
    Zap,
} from 'lucide-react';
import { useState, type ComponentType } from 'react';
import type { SharedPageProps } from '@/types';

interface NavItem {
    id: string;
    label: string;
    href: string;
    icon: ComponentType<{ className?: string }>;
    badgeKey?:
        | 'criticalStocks'
        | 'pendingApprovals'
        | 'pendingAp2t'
        | 'pendingReservation'
        | 'pendingSupervision'
        | 'pendingMutations'
        | 'pendingSweeping';
    children?: NavItem[];
}

interface NavGroup {
    label?: string;
    items: NavItem[];
}

const MASTER_DATA_ACCORDION: NavItem = {
    id: 'kontrak',
    label: 'Master Data',
    href: '/master-data',
    icon: Database,
    children: [
        { id: 'kontrak', label: 'Kontrak KHS', href: '/master-data?tab=contracts', icon: Database },
        { id: 'kontrak', label: 'Kontrak Material', href: '/master-data?tab=materialContracts', icon: PackageCheck },
        { id: 'kontrak', label: 'Harga Satuan KHS', href: '/master-data?tab=khs', icon: FileSpreadsheet },
        { id: 'kontrak', label: 'Mitra Vendor', href: '/master-data?tab=vendors', icon: Truck },
        { id: 'kontrak', label: 'Data Pengawas', href: '/master-data?tab=supervisors', icon: HardHat },
        { id: 'kontrak', label: 'ULP & Penyulang', href: '/master-data?tab=jaringan', icon: Zap },
        { id: 'kontrak', label: 'Standar Konstruksi', href: '/master-data?tab=standar', icon: Compass },
    ],
};

const SUPER_ADMIN_NAV_GROUPS: NavGroup[] = [
    {
        items: [
            { id: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        ],
    },
    {
        label: 'Niaga & Work Order',
        items: [
            { id: 'survey', label: 'Survey Pelanggan', href: '/survey', icon: Compass },
            { id: 'pradaftung', label: 'Potensi Daftung', href: '/pradaftung', icon: ClipboardList, badgeKey: 'pendingAp2t' },
            { id: 'daftung', label: 'Daftar Tunggu', href: '/daftung', icon: FileCheck2 },
            { id: 'wo', label: 'Work Order', href: '/wo', icon: ClipboardCheck },
            { id: 'persetujuan-wo', label: 'Persetujuan Asman', href: '/persetujuan-wo', icon: CheckCircle2, badgeKey: 'pendingApprovals' },
        ],
    },
    {
        label: 'Lapangan & Rekonsiliasi',
        items: [
            { id: 'vendor-ambil', label: 'Pengambilan Vendor', href: '/vendor-ambil', icon: Truck },
            { id: 'verifikasi-pengawas', label: 'Verifikasi Pengawas', href: '/verifikasi-pengawas', icon: HardHat, badgeKey: 'pendingSupervision' },
            { id: 'sweeping-material', label: 'Sweeping Material', href: '/sweeping-material', icon: FileSpreadsheet, badgeKey: 'pendingSweeping' },
        ],
    },
    {
        label: 'Logistik & Gudang',
        items: [
            { id: 'reservasi-material', label: 'Reservasi Material', href: '/reservasi-material', icon: Package, badgeKey: 'pendingReservation' },
            { id: 'stok-gudang', label: 'Stok & Analisis', href: '/stok-gudang', icon: Warehouse, badgeKey: 'criticalStocks' },
            { id: 'mutasi-material', label: 'Mutasi Gudang', href: '/mutasi-material', icon: PackageCheck, badgeKey: 'pendingMutations' },
        ],
    },
    {
        label: 'Master Data & Sistem',
        items: [
            MASTER_DATA_ACCORDION,
            { id: 'audit', label: 'Audit Log', href: '/audit', icon: Activity },
            { id: 'pengaturan', label: 'Manajemen Pengguna', href: '/pengaturan', icon: Settings },
        ],
    },
];

function getNavGroupsForRole(role: string | undefined): NavGroup[] {
    switch (role) {
        case 'Admin Survey':
            return [
                {
                    items: [{ id: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard }],
                },
                {
                    label: 'Operasional Survey',
                    items: [{ id: 'survey', label: 'Survey Pelanggan', href: '/survey', icon: Compass }],
                },
            ];

        case 'Admin Daftung':
            return [
                {
                    items: [{ id: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard }],
                },
                {
                    label: 'Operasional Daftung (AP2T)',
                    items: [
                        { id: 'pradaftung', label: 'Potensi Daftung', href: '/pradaftung', icon: ClipboardList, badgeKey: 'pendingAp2t' },
                        { id: 'daftung', label: 'Daftar Tunggu', href: '/daftung', icon: FileCheck2 },
                    ],
                },
            ];

        case 'Admin WO':
            return [
                {
                    items: [{ id: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard }],
                },
                {
                    label: 'Operasional Work Order',
                    items: [
                        { id: 'daftung', label: 'Daftar Tunggu', href: '/daftung', icon: FileCheck2 },
                        { id: 'wo', label: 'Work Order', href: '/wo', icon: ClipboardCheck },
                        { id: 'persetujuan-wo', label: 'Status Persetujuan', href: '/persetujuan-wo', icon: CheckCircle2, badgeKey: 'pendingApprovals' },
                    ],
                },
                {
                    label: 'Referensi',
                    items: [MASTER_DATA_ACCORDION],
                },
            ];

        case 'Approval':
            return [
                {
                    items: [{ id: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard }],
                },
                {
                    label: 'Otorisasi Work Order',
                    items: [
                        { id: 'persetujuan-wo', label: 'Persetujuan Asman', href: '/persetujuan-wo', icon: CheckCircle2, badgeKey: 'pendingApprovals' },
                        { id: 'wo', label: 'Daftar Work Order', href: '/wo', icon: ClipboardCheck },
                    ],
                },
            ];

        case 'Pengawas':
            return [
                {
                    items: [{ id: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard }],
                },
                {
                    label: 'Pengawasan Lapangan',
                    items: [
                        { id: 'wo', label: 'Work Order', href: '/wo', icon: ClipboardCheck },
                        { id: 'reservasi-material', label: 'Reservasi Material', href: '/reservasi-material', icon: Package, badgeKey: 'pendingReservation' },
                        { id: 'verifikasi-pengawas', label: 'Verifikasi Lapangan', href: '/verifikasi-pengawas', icon: HardHat, badgeKey: 'pendingSupervision' },
                        { id: 'sweeping-material', label: 'Sweeping Material', href: '/sweeping-material', icon: FileSpreadsheet, badgeKey: 'pendingSweeping' },
                    ],
                },
            ];

        case 'Vendor':
            return [
                {
                    items: [{ id: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard }],
                },
                {
                    label: 'Pekerjaan & Material',
                    items: [
                        { id: 'wo', label: 'Work Order', href: '/wo', icon: ClipboardCheck },
                        { id: 'vendor-ambil', label: 'Pengambilan & Retur', href: '/vendor-ambil', icon: Truck },
                        { id: 'sweeping-material', label: 'Sweeping Material', href: '/sweeping-material', icon: FileSpreadsheet, badgeKey: 'pendingSweeping' },
                    ],
                },
            ];

        case 'Admin Gudang':
            return [
                {
                    items: [{ id: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard }],
                },
                {
                    label: 'Operasional Gudang',
                    items: [
                        { id: 'reservasi-material', label: 'Reservasi Material', href: '/reservasi-material', icon: Package, badgeKey: 'pendingReservation' },
                        { id: 'stok-gudang', label: 'Stok & Analisis', href: '/stok-gudang', icon: Warehouse, badgeKey: 'criticalStocks' },
                        { id: 'mutasi-material', label: 'Mutasi Gudang', href: '/mutasi-material', icon: PackageCheck, badgeKey: 'pendingMutations' },
                        { id: 'sweeping-material', label: 'Sweeping Material', href: '/sweeping-material', icon: FileSpreadsheet, badgeKey: 'pendingSweeping' },
                    ],
                },
            ];

        case 'Super Admin':
        default:
            return SUPER_ADMIN_NAV_GROUPS;
    }
}

interface SidebarProps {
    open: boolean;
    onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
    const { url, props } = usePage<SharedPageProps>();
    const { auth, badges } = props;
    const user = auth.user;
    const permissions = auth.permissions ?? {};
    const navGroups = getNavGroupsForRole(user?.role);

    const isOnMasterData = url.startsWith('/master-data');
    const [manualAccordion, setManualAccordion] = useState<boolean | null>(null);
    const masterOpen = manualAccordion ?? isOnMasterData;

    const initials = (user?.name ?? 'PL')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');

    const handleLogout = () => {
        router.post('/logout');
    };

    const handleDevSwitch = (username: string) => {
        if (!username || username === user?.username) return;
        router.post('/dev-switch', { username });
    };

    return (
        <>
            {open && (
                <div
                    className="fixed inset-0 bg-on-surface/35 z-30 lg:hidden"
                    aria-hidden="true"
                    onClick={onClose}
                />
            )}

            <aside
                aria-label="Navigasi utama PROMOTOR PLN"
                className={`fixed inset-y-0 left-0 z-40 w-64 min-h-screen bg-surface-lowest border-r border-outline-variant flex flex-col justify-between p-4 transform transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
                    open ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <div className="flex flex-col gap-4 overflow-y-auto pr-0.5">
                    {/* Brand Logo */}
                    <div className="flex items-center justify-between px-2 pt-1">
                        <Link
                            href="/dashboard"
                            className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-primary rounded-lg"
                        >
                            <div className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0">
                                <Zap className="w-5 h-5" />
                            </div>
                            <div className="flex flex-col">
                                <span className="font-title text-base font-bold text-on-surface leading-tight tracking-tight">
                                    PROMOTOR PLN
                                </span>
                                <span className="text-[11px] text-on-surface-variant flex items-center gap-1">
                                    <Building2 className="w-3 h-3" />
                                    UP3 Banten Selatan
                                </span>
                            </div>
                        </Link>

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Tutup menu"
                            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-on-surface-variant hover:bg-surface-low"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Compact Grouped Primary Navigation */}
                    <nav className="flex flex-col gap-3">
                        {navGroups.map((group, gIdx) => {
                            const visibleItems = group.items.filter(
                                (item) => permissions[item.id] ?? false
                            );
                            if (visibleItems.length === 0) return null;

                            return (
                                <div key={group.label ?? `group-${gIdx}`} className="flex flex-col gap-0.5">
                                    {group.label && (
                                        <p className="px-3 mb-1 text-[10px] font-bold uppercase tracking-wider text-outline">
                                            {group.label}
                                        </p>
                                    )}
                                    {visibleItems.map((item) => {
                                        const Icon = item.icon;

                                        // Collapsible Accordion Item (e.g. Master Data)
                                        if (item.children && item.children.length > 0) {
                                            return (
                                                <div key={item.href} className="flex flex-col gap-0.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setManualAccordion(!masterOpen)}
                                                        aria-expanded={masterOpen}
                                                        className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm font-semibold transition-colors duration-150 ${
                                                            isOnMasterData && !masterOpen
                                                                ? 'bg-primary text-on-primary'
                                                                : isOnMasterData
                                                                  ? 'bg-primary-container/60 text-primary'
                                                                  : 'text-on-surface-variant hover:bg-surface-low hover:text-on-surface'
                                                        }`}
                                                    >
                                                        <span className="flex items-center gap-2.5 min-w-0">
                                                            <Icon className="w-4 h-4 shrink-0" />
                                                            <span className="truncate">{item.label}</span>
                                                        </span>
                                                        <ChevronDown
                                                            className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                                                                masterOpen ? 'rotate-180' : ''
                                                            }`}
                                                        />
                                                    </button>

                                                    {masterOpen && (
                                                        <div className="ml-4 pl-2.5 border-l border-outline-variant flex flex-col gap-0.5 my-0.5">
                                                            {item.children.map((sub) => {
                                                                const SubIcon = sub.icon;
                                                                const subActive =
                                                                    url === sub.href ||
                                                                    (sub.href === '/master-data?tab=contracts' && url === '/master-data');
                                                                return (
                                                                    <Link
                                                                        key={sub.href}
                                                                        href={sub.href}
                                                                        onClick={onClose}
                                                                        aria-current={subActive ? 'page' : undefined}
                                                                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                                                            subActive
                                                                                ? 'bg-primary text-on-primary'
                                                                                : 'text-on-surface-variant hover:bg-surface-low hover:text-on-surface'
                                                                        }`}
                                                                    >
                                                                        <SubIcon className="w-3.5 h-3.5 shrink-0" />
                                                                        <span className="truncate">{sub.label}</span>
                                                                    </Link>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        }

                                        const isActive =
                                            url === item.href ||
                                            (item.href !== '/dashboard' && url.startsWith(item.href));
                                        const badgeValue = item.badgeKey ? badges[item.badgeKey] : 0;

                                        return (
                                            <Link
                                                key={item.href}
                                                href={item.href}
                                                onClick={onClose}
                                                aria-current={isActive ? 'page' : undefined}
                                                className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors duration-150 ${
                                                    isActive
                                                        ? 'bg-primary text-on-primary'
                                                        : 'text-on-surface-variant hover:bg-surface-low hover:text-on-surface'
                                                }`}
                                            >
                                                <span className="flex items-center gap-2.5 min-w-0">
                                                    <Icon className="w-4 h-4 shrink-0" />
                                                    <span className="truncate">{item.label}</span>
                                                </span>

                                                {badgeValue > 0 && (
                                                    <span
                                                        className={`inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full text-[11px] font-semibold tabular-nums shrink-0 ${
                                                            isActive
                                                                ? 'bg-on-primary text-primary'
                                                                : 'bg-primary text-on-primary'
                                                        }`}
                                                    >
                                                        {badgeValue}
                                                    </span>
                                                )}
                                            </Link>
                                        );
                                    })}
                                </div>
                            );
                        })}
                    </nav>
                </div>

                {/* User Profile & Local Role Switcher Footer */}
                <div className="pt-3 mt-3 border-t border-outline-variant flex flex-col gap-3">
                    {auth.isLocal && auth.devSwitchUsers.length > 0 && (
                        <div className="px-1">
                            <label
                                htmlFor="dev-role-switch"
                                className="flex items-center gap-1 text-[11px] font-semibold text-primary mb-1"
                            >
                                <ShieldCheck className="w-3.5 h-3.5" />
                                Dev Switch Role (Lokal)
                            </label>
                            <select
                                id="dev-role-switch"
                                value={user?.username ?? ''}
                                onChange={(e) => handleDevSwitch(e.target.value)}
                                className="w-full text-xs rounded-lg border border-outline-variant bg-surface px-2.5 py-1.5 text-on-surface focus:border-primary focus:outline-none"
                            >
                                {auth.devSwitchUsers.map((u) => (
                                    <option key={u.id} value={u.username}>
                                        {u.role} — {u.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div className="flex items-center justify-between gap-2 px-1">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center text-xs font-bold shrink-0">
                                {initials}
                            </div>
                            <div className="flex flex-col min-w-0">
                                <span className="text-xs font-semibold text-on-surface truncate">
                                    {user?.name ?? 'Pengguna'}
                                </span>
                                <span className="text-[11px] text-on-surface-variant truncate">
                                    {user?.role ?? '-'}
                                </span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            title="Keluar"
                            aria-label="Keluar dari aplikasi"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-on-surface-variant hover:bg-surface-low hover:text-primary transition-colors shrink-0"
                        >
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </aside>
        </>
    );
}

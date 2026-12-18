import { router, useForm, usePage } from '@inertiajs/react';
import { Database, KeyRound, Pencil, Plus, RefreshCw, ShieldCheck, Trash2, UserCheck, UserX, Users, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { KpiCard } from '@/Shared/Components/KpiCard';
import { PaginationBar, usePagination } from '@/Shared/Components/PaginationBar';
import { StatusBadge } from '@/Shared/Components/StatusBadge';
import { AppLayout } from '@/Shared/Layouts/AppLayout';
import type { SharedPageProps } from '@/types';

interface UserRow {
    id: string;
    name: string;
    username: string;
    role: string;
    unit: string | null;
    vendor_name: string | null;
    supervisor_name: string | null;
    nip: string | null;
    phone: string | null;
    email: string | null;
    status: string;
}

interface SettingsProps {
    users: UserRow[];
    roles: string[];
    vendors?: string[];
    supervisors?: string[];
    systemInfo: {
        dbStatus: string;
        dbDriver: string;
        appEnv: string;
        canResetSeed: boolean;
    };
}

export default function Settings({ users, roles, vendors = [], supervisors = [], systemInfo }: SettingsProps) {
    const { props } = usePage<SharedPageProps>();
    const currentUserId = props.auth.user?.id ?? '';
    const isSuperAdmin = props.auth.user?.role === 'Super Admin';

    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('ALL');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [pwdModalOpen, setPwdModalOpen] = useState(false);

    const pwdForm = useForm({
        password: '',
        password_confirmation: '',
    });

    const handleResetMyPassword = (e: FormEvent) => {
        e.preventDefault();
        pwdForm.post('/pengaturan/my-password', {
            preserveScroll: true,
            onSuccess: () => {
                setPwdModalOpen(false);
                pwdForm.reset();
            },
        });
    };

    const form = useForm({
        name: '',
        username: '',
        password: '',
        role: roles[0] ?? 'Admin Survey',
        unit: 'UP3 Banten Selatan',
        vendor_name: '',
        supervisor_name: '',
        nip: '',
        phone: '',
        email: '',
    });

    const stats = useMemo(
        () => ({
            total: users.length,
            aktif: users.filter((u) => u.status === 'AKTIF').length,
            nonaktif: users.filter((u) => u.status !== 'AKTIF').length,
        }),
        [users]
    );

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return users.filter((u) => {
            if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
            if (!q) return true;
            return (
                u.name.toLowerCase().includes(q) ||
                u.username.toLowerCase().includes(q) ||
                u.role.toLowerCase().includes(q) ||
                (u.unit ?? '').toLowerCase().includes(q)
            );
        });
    }, [users, search, roleFilter]);

    const pager = usePagination(filtered, 10);

    const openCreateModal = () => {
        setEditingId(null);
        form.setData({
            name: '',
            username: '',
            password: '',
            role: roles[0] ?? 'Admin Survey',
            unit: 'UP3 Banten Selatan',
            vendor_name: vendors[0] ?? '',
            supervisor_name: supervisors[0] ?? '',
            nip: '',
            phone: '',
            email: '',
        });
        setModalOpen(true);
    };

    const openEditModal = (u: UserRow) => {
        setEditingId(u.id);
        form.setData({
            name: u.name,
            username: u.username,
            password: '',
            role: u.role,
            unit: u.unit ?? 'UP3 Banten Selatan',
            vendor_name: u.vendor_name ?? '',
            supervisor_name: u.supervisor_name ?? '',
            nip: u.nip ?? '',
            phone: u.phone ?? '',
            email: u.email ?? '',
        });
        setModalOpen(true);
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (editingId) {
            form.put(`/pengaturan/users/${editingId}`, {
                preserveScroll: true,
                onSuccess: () => {
                    setModalOpen(false);
                    setEditingId(null);
                    form.reset();
                },
            });
            return;
        }
        form.post('/pengaturan/users', {
            preserveScroll: true,
            onSuccess: () => {
                setModalOpen(false);
                form.reset();
            },
        });
    };

    return (
        <AppLayout
            title="Manajemen Pengguna"
            subtitle="Kelola akun pengguna, pembagian peran, dan status aktif akses aplikasi"
            moduleName="Auth"
            searchPlaceholder="Cari nama, username, role, unit..."
            searchValue={search}
            onSearchChange={setSearch}
            headerActions={
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            pwdForm.reset();
                            setPwdModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs font-semibold text-primary hover:bg-primary-container"
                    >
                        <KeyRound className="w-4 h-4" />
                        <span>Reset Password Super Admin</span>
                    </button>
                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Tambah Akun</span>
                    </button>
                </div>
            }
        >
            <div className="flex flex-col gap-6">
                {/* 4 KPI Strip (Users + DB Health) */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <KpiCard label="Total Akun Pengguna" value={stats.total} icon={Users} tone="sky" />
                    <KpiCard label="Akun Aktif" value={stats.aktif} icon={UserCheck} tone="emerald" />
                    <KpiCard label="Akun Nonaktif" value={stats.nonaktif} icon={UserX} tone="rose" />
                    <KpiCard
                        label={`Database (${systemInfo.dbDriver})`}
                        value={systemInfo.dbStatus}
                        icon={Database}
                        tone={systemInfo.dbStatus === 'Terhubung' ? 'indigo' : 'rose'}
                    />
                </section>

                {/* Full-Width User Catalog */}
                <section className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <select
                                value={roleFilter}
                                onChange={(e) => setRoleFilter(e.target.value)}
                                className="px-3 py-1.5 rounded-lg border border-outline-variant bg-surface text-xs font-semibold text-on-surface"
                            >
                                <option value="ALL">Semua Role</option>
                                {roles.map((r) => (
                                    <option key={r} value={r}>
                                        {r}
                                    </option>
                                ))}
                            </select>
                            <span className="text-xs text-on-surface-variant">
                                Environment: <strong className="font-mono text-on-surface">{systemInfo.appEnv}</strong>
                            </span>
                        </div>

                        {isSuperAdmin && systemInfo.canResetSeed && (
                            <button
                                type="button"
                                onClick={() => {
                                    if (window.confirm('Muat ulang seed data awal ke database lokal?')) {
                                        router.post('/pengaturan/reset-seed');
                                    }
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-low border border-outline-variant text-xs font-semibold text-primary hover:bg-primary-container"
                            >
                                <RefreshCw className="w-3.5 h-3.5" />
                                Muat Ulang Seed (Lokal)
                            </button>
                        )}
                    </div>

                    <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-surface-low border-b border-outline-variant text-on-surface-variant uppercase tracking-wider text-[11px]">
                                    <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Nama &amp; Username</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Role</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Unit / Tautan</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Kontak</th>
                                    <th className="py-2.5 px-4 font-semibold whitespace-nowrap">Status</th>
                                    <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant">
                                {pager.paginatedItems.map((u) => {
                                    const isSelf = u.id === currentUserId;
                                    return (
                                        <tr key={u.id} className="hover:bg-surface-low/60">
                                            <td className="py-3 px-4 whitespace-nowrap">
                                                <div className="font-semibold text-sm text-on-surface">{u.name}</div>
                                                <div className="font-mono text-primary">{u.username}</div>
                                            </td>
                                            <td className="py-3 px-4 whitespace-nowrap">
                                                <StatusBadge label={u.role} />
                                            </td>
                                            <td className="py-3 px-4 whitespace-nowrap">
                                                <div className="text-on-surface">{u.unit ?? '-'}</div>
                                                {u.vendor_name && (
                                                    <div className="text-[11px] text-primary font-medium">Vendor: {u.vendor_name}</div>
                                                )}
                                                {u.supervisor_name && (
                                                    <div className="text-[11px] text-primary font-medium">Pengawas: {u.supervisor_name}</div>
                                                )}
                                            </td>
                                            <td className="py-3 px-4 whitespace-nowrap text-on-surface-variant">
                                                <div className="font-mono">{u.phone ?? '-'}</div>
                                                <div className="text-[11px]">{u.email ?? '-'}</div>
                                            </td>
                                            <td className="py-3 px-4 whitespace-nowrap">
                                                <StatusBadge label={u.status} dot />
                                            </td>
                                            <td className="py-3 px-4 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(u)}
                                                        title={`Edit akun ${u.username}`}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-outline-variant bg-surface-lowest text-primary font-semibold hover:bg-primary/10"
                                                    >
                                                        <Pencil className="w-3.5 h-3.5" />
                                                        Edit
                                                    </button>
                                                    {!isSelf && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    router.post(`/pengaturan/users/${u.id}/toggle-status`, {}, { preserveScroll: true })
                                                                }
                                                                className="px-2.5 py-1.5 rounded-lg border border-outline-variant hover:bg-surface-low font-semibold text-on-surface"
                                                            >
                                                                {u.status === 'AKTIF' ? 'Nonaktifkan' : 'Aktifkan'}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    if (window.confirm(`Hapus permanen akun ${u.username}? (Disarankan Nonaktifkan jika akun sudah memiliki riwayat transaksi)`)) {
                                                                        router.delete(`/pengaturan/users/${u.id}`, { preserveScroll: true });
                                                                    }
                                                                }}
                                                                title={`Hapus akun ${u.username}`}
                                                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-outline hover:text-rose-700 hover:bg-rose-50"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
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

            {/* Create / Edit User Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-40 bg-on-surface/50 overflow-y-auto p-3 sm:p-5 flex items-start justify-center">
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-lg my-6 shadow-xl overflow-hidden"
                    >
                        <header className="bg-primary text-on-primary px-6 py-4 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <ShieldCheck className="w-5 h-5" />
                                <h2 className="font-headline text-base font-bold">
                                    {editingId ? 'Edit Akun Pengguna' : 'Tambah Akun Pengguna Baru'}
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                aria-label="Tutup modal akun"
                                className="p-1 rounded-lg text-on-primary/80 hover:text-on-primary hover:bg-on-primary/15"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </header>

                        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-3">
                            <div>
                                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Nama Lengkap *</label>
                                <input
                                    type="text"
                                    placeholder="Nama lengkap pengguna"
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Username *</label>
                                    <input
                                        type="text"
                                        placeholder="mis. admin.wo"
                                        value={form.data.username}
                                        onChange={(e) => form.setData('username', e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                                        {editingId ? 'Reset Password (Opsional)' : 'Password Awal *'}
                                    </label>
                                    <input
                                        type="password"
                                        placeholder={editingId ? 'Kosongkan jika tidak diubah' : 'Min. 6 karakter'}
                                        value={form.data.password}
                                        onChange={(e) => form.setData('password', e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                        required={!editingId}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Peran (Role) *</label>
                                    <select
                                        value={form.data.role}
                                        onChange={(e) => form.setData('role', e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                    >
                                        {roles.map((r) => (
                                            <option key={r} value={r}>{r}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Unit Kerja</label>
                                    <input
                                        type="text"
                                        placeholder="UP3 Banten Selatan"
                                        value={form.data.unit}
                                        onChange={(e) => form.setData('unit', e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                    />
                                </div>
                            </div>

                            {form.data.role === 'Vendor' && (
                                <div>
                                    <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Perusahaan Vendor Terkait *</label>
                                    <select
                                        value={form.data.vendor_name}
                                        onChange={(e) => form.setData('vendor_name', e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                    >
                                        <option value="">-- Pilih Perusahaan Vendor --</option>
                                        {vendors.map((v) => (
                                            <option key={v} value={v}>{v}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {form.data.role === 'Pengawas' && (
                                <div>
                                    <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Nama Pengawas Terkait *</label>
                                    <select
                                        value={form.data.supervisor_name}
                                        onChange={(e) => form.setData('supervisor_name', e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                    >
                                        <option value="">-- Pilih Nama Pengawas --</option>
                                        {supervisors.map((s) => (
                                            <option key={s} value={s}>{s}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">No. Telepon</label>
                                    <input
                                        type="text"
                                        placeholder="0812-xxxx-xxxx"
                                        value={form.data.phone}
                                        onChange={(e) => form.setData('phone', e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Email</label>
                                    <input
                                        type="email"
                                        placeholder="nama@pln.co.id"
                                        value={form.data.email}
                                        onChange={(e) => form.setData('email', e.target.value)}
                                        className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant mt-1">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface-variant hover:bg-surface"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover disabled:opacity-60"
                                >
                                    <Plus className="w-4 h-4" />
                                    <span>{editingId ? 'Simpan Perubahan' : 'Simpan Akun'}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Reset Password Super Admin Modal */}
            {pwdModalOpen && (
                <div className="fixed inset-0 z-40 bg-on-surface/50 overflow-y-auto p-3 sm:p-5 flex items-center justify-center">
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-md shadow-xl overflow-hidden"
                    >
                        <header className="bg-primary text-on-primary px-6 py-4 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <KeyRound className="w-5 h-5" />
                                <h2 className="font-headline text-base font-bold">Reset Password Super Admin</h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPwdModalOpen(false)}
                                aria-label="Tutup modal reset password"
                                className="p-1 rounded-lg text-on-primary/80 hover:text-on-primary hover:bg-on-primary/15"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </header>
                        <form onSubmit={handleResetMyPassword} className="p-6 flex flex-col gap-3">
                            <p className="text-xs text-on-surface-variant">
                                Perbarui kata sandi untuk akun <strong className="font-mono text-on-surface">{props.auth.user?.username}</strong>.
                            </p>
                            <div>
                                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Password Baru *</label>
                                <input
                                    type="password"
                                    minLength={6}
                                    placeholder="Minimal 6 karakter"
                                    value={pwdForm.data.password}
                                    onChange={(e) => pwdForm.setData('password', e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                    required
                                />
                                {pwdForm.errors.password && (
                                    <p className="text-[11px] text-rose-600 mt-1">{pwdForm.errors.password}</p>
                                )}
                            </div>
                            <div>
                                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Konfirmasi Password Baru *</label>
                                <input
                                    type="password"
                                    minLength={6}
                                    placeholder="Ulangi password baru"
                                    value={pwdForm.data.password_confirmation}
                                    onChange={(e) => pwdForm.setData('password_confirmation', e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                    required
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant mt-1">
                                <button
                                    type="button"
                                    onClick={() => setPwdModalOpen(false)}
                                    className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface-variant hover:bg-surface"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={pwdForm.processing}
                                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover disabled:opacity-60"
                                >
                                    <KeyRound className="w-4 h-4" />
                                    <span>Simpan Password</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}

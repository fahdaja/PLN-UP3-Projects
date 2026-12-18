import { router, usePage } from '@inertiajs/react';
import { CheckCircle2, ClipboardCheck, Clock, FileText, Hammer, Package, Plus, RotateCcw, Trash2, UserCheck, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import {
    CreateWoModal,
    type ContractOption,
    type DaftungOption,
    type SupervisorOption,
} from '@/Modules/WorkOrder/Components/CreateWoModal';
import { OfficialWoRabDocument } from '@/Modules/WorkOrder/Components/OfficialWoRabDocument';
import { KpiCard } from '@/Shared/Components/KpiCard';
import { PaginationBar, usePagination } from '@/Shared/Components/PaginationBar';
import { StatusBadge } from '@/Shared/Components/StatusBadge';
import { AppLayout } from '@/Shared/Layouts/AppLayout';
import type { SharedPageProps } from '@/types';

interface WoMaterialRow {
    idx: number;
    kode: string | null;
    material: string;
    qty_reksis: number;
    unit: string;
    harga_satuan: number | null;
}

interface WoJasaRow {
    idx: number;
    kode: string | null;
    deskripsi: string;
    qty_target: number;
    unit: string;
    harga_satuan: number | null;
}

interface SupervisorHistoryEntry {
    slot: string;
    from: string;
    to: string;
    reason: string;
    by: string;
    at: string;
}

interface WorkOrderRow {
    id: string;
    no_work_order: string;
    daftung_id: string | null;
    customer_name: string;
    category: string;
    vendor: string;
    spk_number: string | null;
    supervisor: string;
    supervisor1: string | null;
    supervisor2: string | null;
    narahubung: string | null;
    phone: string | null;
    progress: number;
    progress_material: number | null;
    progress_jasa: number | null;
    status: string;
    approval_status: string | null;
    rejection_reason: string | null;
    approver_name: string | null;
    approver_signature: string | null;
    supervisor_history: SupervisorHistoryEntry[] | null;
    materials: WoMaterialRow[];
    jasa_items: WoJasaRow[];
}

interface WorkOrderPageProps {
    workOrders: WorkOrderRow[];
    daftungs: DaftungOption[];
    contracts: ContractOption[];
    supervisors: SupervisorOption[];
}

export default function WorkOrderIndex({ workOrders, daftungs, contracts, supervisors }: WorkOrderPageProps) {
    const { props } = usePage<SharedPageProps>();
    const role = props.auth.user?.role ?? '';
    const isSuperAdmin = role === 'Super Admin';
    const isVendor = role === 'Vendor';
    const isPengawas = role === 'Pengawas';
    const isExecutionRole = isVendor || isPengawas;
    const canManageWo = isSuperAdmin || role === 'Admin WO' || role === 'Admin Daftung';

    const pageHeader = isVendor
        ? {
              title: 'Work Order',
              subtitle: 'Daftar Work Order, progres pekerjaan, dan dokumen RAB yang ditugaskan kepada perusahaan Anda',
          }
        : isPengawas
          ? {
                title: 'Work Order',
                subtitle: 'Daftar Work Order, progres material & jasa, serta dokumen RAB di bawah pengawasan Anda',
            }
          : role === 'Approval'
            ? {
                  title: 'Daftar Work Order',
                  subtitle: 'Pantau seluruh Work Order beserta status otorisasi dan dokumen RAB resmi PLN',
              }
            : {
                  title: 'Work Order (P1 / P2 / Tiang)',
                  subtitle: 'Terbitkan Work Order per kategori pemasangan, atur pengawas, dan kelola dokumen RAB',
              };

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
    const [showCreate, setShowCreate] = useState(false);

    // RAB Modal
    const [rabWo, setRabWo] = useState<WorkOrderRow | null>(null);
    const [rabEditMode, setRabEditMode] = useState(false);
    const [matEdits, setMatEdits] = useState<Record<number, number>>({});
    const [jasaEdits, setJasaEdits] = useState<Record<number, number>>({});

    // Reassign Supervisor Modal (sliced from V1 WorkOrderView)
    const [reassignWo, setReassignWo] = useState<WorkOrderRow | null>(null);
    const [reassignSlot, setReassignSlot] = useState<'Pengawas 1' | 'Pengawas 2'>('Pengawas 1');
    const [reassignNewSup, setReassignNewSup] = useState('');
    const [reassignReason, setReassignReason] = useState('');

    const stats = useMemo(() => {
        const total = workOrders.length;
        const avgMaterial =
            total > 0
                ? Math.round(workOrders.reduce((acc, w) => acc + Number(w.progress_material ?? 0), 0) / total)
                : 0;
        const avgJasa =
            total > 0
                ? Math.round(workOrders.reduce((acc, w) => acc + Number(w.progress_jasa ?? w.progress ?? 0), 0) / total)
                : 0;
        const completed = workOrders.filter(
            (w) => Number(w.progress_jasa ?? w.progress ?? 0) >= 100
        ).length;

        return {
            total,
            pending: workOrders.filter((w) => w.approval_status === 'PENDING').length,
            approved: workOrders.filter((w) => w.approval_status === 'APPROVED').length,
            rejected: workOrders.filter((w) => w.approval_status === 'REJECTED').length,
            avgMaterial,
            avgJasa,
            completed,
        };
    }, [workOrders]);

    const filteredWos = useMemo(() => {
        const q = search.trim().toLowerCase();
        return workOrders.filter((w) => {
            if (statusFilter !== 'ALL' && w.approval_status !== statusFilter) return false;
            if (!q) return true;
            return (
                w.no_work_order.toLowerCase().includes(q) ||
                w.customer_name.toLowerCase().includes(q) ||
                w.vendor.toLowerCase().includes(q) ||
                (w.spk_number ?? '').toLowerCase().includes(q)
            );
        });
    }, [workOrders, search, statusFilter]);

    const woPager = usePagination(filteredWos, 10);

    const handleReassignSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!reassignWo || !reassignNewSup || !reassignReason.trim()) return;
        router.post(
            `/wo/${reassignWo.id}/reassign-supervisor`,
            { slot: reassignSlot, new_supervisor: reassignNewSup, reason: reassignReason },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setReassignWo(null);
                    setReassignReason('');
                },
            }
        );
    };

    const openRabModal = (wo: WorkOrderRow) => {
        setRabWo(wo);
        const mMap: Record<number, number> = {};
        wo.materials.forEach((m) => {
            mMap[m.idx] = m.qty_reksis;
        });
        const jMap: Record<number, number> = {};
        wo.jasa_items.forEach((j) => {
            jMap[j.idx] = j.qty_target;
        });
        setMatEdits(mMap);
        setJasaEdits(jMap);
    };

    const handleSaveVolume = () => {
        if (!rabWo) return;
        router.post(
            `/wo/${rabWo.id}/volume`,
            {
                materials: rabWo.materials.map((m) => ({
                    idx: m.idx,
                    qty_reksis: matEdits[m.idx] ?? m.qty_reksis,
                })),
                jasaItems: rabWo.jasa_items.map((j) => ({
                    idx: j.idx,
                    qty_target: jasaEdits[j.idx] ?? j.qty_target,
                })),
            },
            { preserveScroll: true, onSuccess: () => setRabWo(null) }
        );
    };

    return (
        <AppLayout
            title={pageHeader.title}
            subtitle={pageHeader.subtitle}
            moduleName="WorkOrder"
            searchPlaceholder={isVendor ? 'Cari No. WO, pelanggan, SPK...' : 'Cari No. WO, pelanggan, vendor, SPK...'}
            searchValue={search}
            onSearchChange={setSearch}
            headerActions={
                canManageWo ? (
                    <button
                        type="button"
                        onClick={() => setShowCreate(true)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Terbitkan WO</span>
                    </button>
                ) : null
            }
        >
            <div className="flex flex-col gap-6">
                {/* 4 Role-Adaptive KPI Strip */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {isExecutionRole ? (
                        <>
                            <KpiCard label="WO Ditugaskan" value={stats.total} icon={ClipboardCheck} tone="sky" />
                            <KpiCard label="Rata-rata Progres Material" value={`${stats.avgMaterial}%`} icon={Package} tone="cyan" />
                            <KpiCard label="Rata-rata Progres Jasa" value={`${stats.avgJasa}%`} icon={Hammer} tone="violet" />
                            <KpiCard label="WO Selesai 100%" value={stats.completed} icon={CheckCircle2} tone="emerald" />
                        </>
                    ) : (
                        <>
                            <KpiCard label="Total Work Order" value={stats.total} icon={ClipboardCheck} tone="sky" />
                            <KpiCard label="Menunggu Asman" value={stats.pending} icon={Clock} tone="amber" />
                            <KpiCard label="Disetujui (Konstruksi)" value={stats.approved} icon={CheckCircle2} tone="emerald" />
                            <KpiCard label="Dikembalikan / Revisi" value={stats.rejected} icon={RotateCcw} tone="rose" />
                        </>
                    )}
                </section>

                <section className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                    {!isExecutionRole && (
                        <div className="flex flex-wrap items-center gap-1.5 bg-surface p-1 rounded-xl border border-outline-variant w-fit">
                            {(
                                [
                                    { id: 'ALL', label: 'Semua' },
                                    { id: 'PENDING', label: 'Menunggu Asman' },
                                    { id: 'APPROVED', label: 'Disetujui' },
                                    { id: 'REJECTED', label: 'Revisi' },
                                ] as const
                            ).map((t) => (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => setStatusFilter(t.id)}
                                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                                        statusFilter === t.id ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
                                    }`}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="bg-surface-low border-b border-outline-variant text-on-surface-variant uppercase tracking-wider text-[11px]">
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">No. WO</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Daftung</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Pelanggan</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Paket</th>
                                    {!isVendor && (
                                        <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Vendor</th>
                                    )}
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Pengawas</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Progress Material</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Progress Jasa</th>
                                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Status</th>
                                    <th className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant">
                                {woPager.paginatedItems.map((wo) => {
                                    const paketLabel =
                                        wo.category === 'Paket 1'
                                            ? 'Paket 1 (JTM)'
                                            : wo.category === 'Paket 2'
                                              ? 'Paket 2 (JTR)'
                                              : 'Tiang (Tiang Beton)';
                                    const progMat = Math.min(100, Math.max(0, Number(wo.progress_material ?? 0)));
                                    const progJasa = Math.min(100, Math.max(0, Number(wo.progress_jasa ?? wo.progress ?? 0)));

                                    return (
                                        <tr key={wo.id} className="hover:bg-surface-low/60 align-top">
                                            <td className="py-3 px-3 font-mono font-semibold text-primary whitespace-nowrap">
                                                {wo.no_work_order}
                                            </td>
                                            <td className="py-3 px-3 font-mono text-on-surface-variant whitespace-nowrap">
                                                {wo.daftung_id ?? '-'}
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                <div className="font-semibold text-on-surface">{wo.customer_name}</div>
                                                {wo.rejection_reason && (
                                                    <div className="text-[11px] text-rose-700 font-medium mt-0.5">
                                                        Revisi: {wo.rejection_reason}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                <StatusBadge label={paketLabel} value={wo.category} />
                                            </td>
                                            {!isVendor && (
                                                <td className="py-3 px-3 whitespace-nowrap">
                                                    <div className="font-semibold text-on-surface">{wo.vendor}</div>
                                                    <div className="font-mono text-[11px] text-on-surface-variant mt-0.5">
                                                        SPK: {wo.spk_number ?? '-'}
                                                    </div>
                                                    {wo.narahubung && (
                                                        <div className="text-[10px] text-on-surface-variant">PIC: {wo.narahubung}</div>
                                                    )}
                                                </td>
                                            )}
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex items-center gap-1.5">
                                                        <StatusBadge label="P1" tone="violet" className="px-1.5 py-0 text-[10px]" />
                                                        <span className="text-on-surface font-medium">{wo.supervisor1 ?? wo.supervisor}</span>
                                                    </div>
                                                    {wo.supervisor2 && (
                                                        <div className="flex items-center gap-1.5">
                                                            <StatusBadge label="P2" tone="teal" className="px-1.5 py-0 text-[10px]" />
                                                            <span className="text-on-surface-variant">{wo.supervisor2}</span>
                                                        </div>
                                                    )}
                                                    {canManageWo && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setReassignWo(wo);
                                                                setReassignSlot('Pengawas 1');
                                                                setReassignNewSup(supervisors[0]?.name ?? '');
                                                            }}
                                                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline w-fit mt-0.5"
                                                        >
                                                            <UserCheck className="w-3 h-3" />
                                                            Alihkan
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                <div className="flex items-center gap-2 min-w-[96px]">
                                                    <div className="flex-1 h-2 bg-surface-low rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full bg-cyan-500 rounded-full transition-all"
                                                            style={{ width: `${progMat}%` }}
                                                        />
                                                    </div>
                                                    <span className="font-mono font-semibold text-on-surface tabular-nums w-9 text-right">
                                                        {progMat}%
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                <div className="flex items-center gap-2 min-w-[96px]">
                                                    <div className="flex-1 h-2 bg-surface-low rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full bg-emerald-500 rounded-full transition-all"
                                                            style={{ width: `${progJasa}%` }}
                                                        />
                                                    </div>
                                                    <span className="font-mono font-semibold text-on-surface tabular-nums w-9 text-right">
                                                        {progJasa}%
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                <StatusBadge label={wo.status} dot />
                                            </td>
                                            <td className="py-3 px-3 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-1.5">
                                                    {wo.approval_status === 'REJECTED' && canManageWo && (
                                                        <button
                                                            type="button"
                                                            onClick={() => router.post(`/wo/${wo.id}/resubmit`, {}, { preserveScroll: true })}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-on-primary font-semibold hover:bg-primary-hover"
                                                        >
                                                            <RotateCcw className="w-3.5 h-3.5" />
                                                            Ajukan Ulang
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => openRabModal(wo)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-low border border-outline-variant text-primary font-semibold hover:bg-primary-container"
                                                    >
                                                        <FileText className="w-3.5 h-3.5" />
                                                        DOKUMEN WO
                                                    </button>
                                                    {isSuperAdmin && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                if (window.confirm(`Hapus WO ${wo.no_work_order}?`)) {
                                                                    router.delete(`/wo/${wo.id}`, { preserveScroll: true });
                                                                }
                                                            }}
                                                            className="p-1.5 text-outline hover:text-rose-700"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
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
                        page={woPager.page}
                        pageSize={woPager.pageSize}
                        totalItems={woPager.totalItems}
                        totalPages={woPager.totalPages}
                        startIndex={woPager.startIndex}
                        endIndex={woPager.endIndex}
                        onPageChange={woPager.setPage}
                        onPageSizeChange={woPager.setPageSize}
                    />
                </section>
            </div>

            {/* Modal Ganti Pengawas */}
            {reassignWo && (
                <div className="fixed inset-0 z-50 bg-on-surface/45 flex items-center justify-center p-4">
                    <div className="w-full max-w-md bg-surface-lowest border border-outline-variant rounded-2xl overflow-hidden shadow-xl">
                        <header className="px-6 py-4 bg-primary text-on-primary flex items-center justify-between">
                            <div>
                                <p className="font-mono text-[11px] text-accent-soft">{reassignWo.no_work_order}</p>
                                <h2 className="font-headline text-base font-semibold">Ganti Pengawas Lapangan</h2>
                            </div>
                            <button type="button" onClick={() => setReassignWo(null)} className="p-1">
                                <X className="w-5 h-5" />
                            </button>
                        </header>
                        <form onSubmit={handleReassignSubmit} className="p-6 flex flex-col gap-3.5 text-xs">
                            <select
                                value={reassignSlot}
                                onChange={(e) => setReassignSlot(e.target.value as 'Pengawas 1' | 'Pengawas 2')}
                                className="px-3 py-2 rounded-lg border border-outline-variant"
                            >
                                <option value="Pengawas 1">Pengawas 1 (UP3)</option>
                                <option value="Pengawas 2">Pengawas 2 (ULP)</option>
                            </select>
                            <select
                                value={reassignNewSup}
                                onChange={(e) => setReassignNewSup(e.target.value)}
                                className="px-3 py-2 rounded-lg border border-outline-variant"
                                required
                            >
                                {supervisors.map((s) => (
                                    <option key={s.id} value={s.name}>{s.name} ({s.category} • {s.unit ?? s.role})</option>
                                ))}
                            </select>
                            <textarea
                                rows={2}
                                required
                                value={reassignReason}
                                onChange={(e) => setReassignReason(e.target.value)}
                                placeholder="Alasan pergantian pengawas..."
                                className="px-3 py-2 rounded-lg border border-outline-variant"
                            />
                            {reassignWo.supervisor_history && reassignWo.supervisor_history.length > 0 && (
                                <div className="p-3 rounded-lg bg-surface border border-outline-variant text-[11px] flex flex-col gap-1">
                                    <span className="font-semibold text-primary">Riwayat Pergantian:</span>
                                    {reassignWo.supervisor_history.map((h, i) => (
                                        <div key={i}>{h.at} • {h.slot}: {h.from} → <strong>{h.to}</strong> ({h.reason})</div>
                                    ))}
                                </div>
                            )}
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setReassignWo(null)} className="px-4 py-2 rounded-lg border border-outline-variant font-semibold">
                                    Batal
                                </button>
                                <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-on-primary font-semibold">
                                    Simpan Pengawas
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Wide Modal: Multi-Package Apply Work Order (Paket 1, Paket 2, WO Tiang) */}
            {showCreate && (
                <CreateWoModal
                    daftungs={daftungs}
                    contracts={contracts}
                    supervisors={supervisors}
                    existingWorkOrders={workOrders}
                    defaultCreatorName={props.auth.user?.name ?? ''}
                    defaultCreatorRole={props.auth.user?.role ?? 'Admin WO'}
                    onClose={() => setShowCreate(false)}
                />
            )}

            {/* Official PLN A4 RAB Document Modal (Matches V1 WORK_ORDER PDF) */}
            {rabWo && (
                <OfficialWoRabDocument
                    wo={rabWo}
                    canManageWo={canManageWo}
                    editMode={rabEditMode}
                    onToggleEdit={() => setRabEditMode((v) => !v)}
                    matEdits={matEdits}
                    jasaEdits={jasaEdits}
                    onChangeMat={(idx, val) => setMatEdits((p) => ({ ...p, [idx]: val }))}
                    onChangeJasa={(idx, val) => setJasaEdits((p) => ({ ...p, [idx]: val }))}
                    onSaveVolume={() => {
                        handleSaveVolume();
                        setRabEditMode(false);
                    }}
                    onClose={() => {
                        setRabEditMode(false);
                        setRabWo(null);
                    }}
                />
            )}
        </AppLayout>
    );
}

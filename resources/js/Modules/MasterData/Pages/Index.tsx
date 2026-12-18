import { router, useForm, usePage } from '@inertiajs/react';
import { Eye, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { MasterDetailModal, type MasterDetailPayload } from '@/Modules/MasterData/Components/MasterDetailModal';
import { PaginationBar, usePagination } from '@/Shared/Components/PaginationBar';
import { StatusBadge } from '@/Shared/Components/StatusBadge';
import { AppLayout } from '@/Shared/Layouts/AppLayout';

interface ContractRow {
    id: string;
    spk_number: string;
    title: string;
    vendor_id: string;
    vendor_name: string;
    jenis_pekerjaan: string;
    tipe_pengadaan: string;
    total_pagu: number;
    used_pagu: number;
    sisa_pagu: number;
    valid_from: string;
    valid_to: string;
    supervisor_name: string | null;
    status: string;
}

interface VendorRow {
    id: string;
    name: string;
    director: string;
    address?: string | null;
    phone: string;
    email: string;
    jenis_pekerjaan: string[];
    valid_to: string;
    status: string;
}

interface SupervisorRow {
    id: string;
    name: string;
    role: string;
    category: string;
    unit: string;
    nip: string | null;
    phone: string | null;
    status: string;
}

interface UlpRow {
    id: string;
    code: string | null;
    name: string;
    address: string | null;
    manager: string | null;
    status: string;
}

interface PenyulangRow {
    id: string;
    kode: string | null;
    name: string;
    gardu_induk: string | null;
    ulp: string | null;
    status: string;
}

interface ConstructionRuleRow {
    network: string;
    tiang_label: string;
    konstruksi_label: string;
    conductor_label: string;
    tiang_list: string[];
    konstruksi_list: string[];
}

interface MaterialContractRow {
    id: string;
    nota_dinas: string;
    judul_pengadaan: string | null;
    nomor_spk: string;
    nama_vendor: string;
    nilai_spk: number;
    valid_from: string;
    valid_to: string;
    status: string;
    items?: { id: string; kode: string | null; deskripsi: string; satuan: string; volume: number; harga_satuan: number; total_harga: number }[];
}

interface KhsOverrideRow {
    id: string;
    paket: string;
    section: string;
    kode: string;
    desc: string;
    sat: string;
    harga_satuan: number;
    tahun_berlaku: string | null;
    updated_by: string | null;
}

interface MasterDataProps {
    master: {
        contracts: ContractRow[];
        vendors: VendorRow[];
        supervisors: SupervisorRow[];
        ulps: UlpRow[];
        penyulangs: PenyulangRow[];
        materialContracts: MaterialContractRow[];
        khsOverrides: KhsOverrideRow[];
        constructionRules: ConstructionRuleRow[];
    };
}

type TabKey = 'contracts' | 'materialContracts' | 'khs' | 'vendors' | 'supervisors' | 'jaringan' | 'standar';

const formatRupiah = (val: number): string =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(val);

const VALID_TABS: TabKey[] = ['contracts', 'materialContracts', 'khs', 'vendors', 'supervisors', 'jaringan', 'standar'];

const TAB_META: Record<TabKey, { title: string; subtitle: string; searchPlaceholder: string }> = {
    contracts: {
        title: 'Kontrak KHS',
        subtitle: 'Daftar kontrak KHS jasa & konstruksi yang aktif untuk penerbitan Work Order',
        searchPlaceholder: 'Cari No. SPK, judul kontrak, vendor...',
    },
    materialContracts: {
        title: 'Kontrak Material',
        subtitle: 'Daftar Nota Dinas dan SPK pengadaan material gudang UP3 Banten Selatan',
        searchPlaceholder: 'Cari Nota Dinas, SPK, vendor...',
    },
    khs: {
        title: 'Harga Satuan KHS',
        subtitle: 'Daftar tarif satuan material dan jasa KHS sebagai dasar perhitungan RAB',
        searchPlaceholder: 'Cari kode atau uraian tarif KHS...',
    },
    vendors: {
        title: 'Mitra Vendor',
        subtitle: 'Daftar perusahaan mitra pelaksana konstruksi JTM, JTR, dan Tiang',
        searchPlaceholder: 'Cari nama vendor atau direktur...',
    },
    supervisors: {
        title: 'Data Pengawas',
        subtitle: 'Daftar Pengawas 1 (UP3) dan Pengawas 2 (TL Teknik ULP) untuk penugasan WO',
        searchPlaceholder: 'Cari nama pengawas, jabatan, atau unit...',
    },
    jaringan: {
        title: 'ULP & Penyulang',
        subtitle: 'Daftar unit layanan pelanggan (ULP) dan penyulang gardu induk',
        searchPlaceholder: 'Cari ULP atau penyulang...',
    },
    standar: {
        title: 'Standar Konstruksi',
        subtitle: 'Daftar tipe tiang dan kode konstruksi jaringan untuk survey dan RAB',
        searchPlaceholder: 'Cari standar konstruksi...',
    },
};

function parseTabFromUrl(url: string): TabKey {
    const queryIndex = url.indexOf('?');
    if (queryIndex === -1) return 'contracts';
    const params = new URLSearchParams(url.slice(queryIndex + 1));
    const tab = params.get('tab') as TabKey | null;
    return tab && VALID_TABS.includes(tab) ? tab : 'contracts';
}

export default function MasterDataIndex({ master }: MasterDataProps) {
    const { url } = usePage();
    const activeTab = parseTabFromUrl(url);
    const activeMeta = TAB_META[activeTab];
    const [search, setSearch] = useState('');
    const [detailModal, setDetailModal] = useState<MasterDetailPayload | null>(null);
    const [formModalOpen, setFormModalOpen] = useState(false);
    const [jaringanFormMode, setJaringanFormMode] = useState<'ulp' | 'penyulang'>('ulp');

    const contractForm = useForm({
        spk_number: '',
        title: '',
        vendor_id: master.vendors[0]?.id ?? '',
        jenis_pekerjaan: 'Paket 1',
        tipe_pengadaan: 'JASA',
        total_pagu: '1500000000',
        valid_from: '01 Jan 2026',
        valid_to: '31 Des 2026',
        supervisor_name: master.supervisors[0]?.name ?? '',
        status: 'AKTIF',
    });

    const supervisorForm = useForm({
        name: '',
        role: '',
        category: 'Pengawas 2',
        unit: master.ulps[0]?.name ?? 'UP3 Banten Selatan',
        nip: '',
        phone: '',
        status: 'AKTIF',
    });

    const [editingContractId, setEditingContractId] = useState<string | null>(null);
    const [editingMatContractId, setEditingMatContractId] = useState<string | null>(null);
    const [editingKhsId, setEditingKhsId] = useState<string | null>(null);
    const [editingVendorId, setEditingVendorId] = useState<string | null>(null);
    const [editingSupervisorId, setEditingSupervisorId] = useState<string | null>(null);
    const [editingUlpId, setEditingUlpId] = useState<string | null>(null);
    const [editingPenyulangId, setEditingPenyulangId] = useState<string | null>(null);

    const khsForm = useForm({
        id: '',
        paket: 'Paket 1',
        section: 'JTM',
        kode: '',
        desc: '',
        sat: 'kms',
        harga_satuan: '',
        tahun_berlaku: '2026',
    });

    const handleSaveKhs = (e: FormEvent) => {
        e.preventDefault();
        khsForm.post('/master-data/khs', {
            preserveScroll: true,
            onSuccess: () => {
                setEditingKhsId(null);
                setFormModalOpen(false);
                khsForm.reset('id', 'kode', 'desc', 'harga_satuan');
            },
        });
    };

    const vendorForm = useForm({
        name: '',
        director: '',
        phone: '',
        email: '',
        address: 'UP3 Banten Selatan',
        jenis_pekerjaan: ['Paket 1'],
        valid_to: '31 Des 2026',
        status: 'AKTIF',
    });

    const handleCreateVendor = (e: FormEvent) => {
        e.preventDefault();
        if (editingVendorId) {
            vendorForm.put(`/master-data/vendors/${editingVendorId}`, {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingVendorId(null);
                    setFormModalOpen(false);
                    vendorForm.reset('name', 'director', 'phone', 'email');
                },
            });
            return;
        }
        vendorForm.post('/master-data/vendors', {
            preserveScroll: true,
            onSuccess: () => {
                setFormModalOpen(false);
                vendorForm.reset('name', 'director', 'phone', 'email');
            },
        });
    };

    const matContractForm = useForm({
        nota_dinas: '',
        judul_pengadaan: '',
        nomor_spk: '',
        nama_vendor: '',
        nilai_spk: '',
        valid_from: '01 Jan 2026',
        valid_to: '31 Des 2026',
        status: 'AKTIF',
    });

    const handleCreateMatContract = (e: FormEvent) => {
        e.preventDefault();
        if (editingMatContractId) {
            matContractForm.put(`/master-data/material-contracts/${editingMatContractId}`, {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingMatContractId(null);
                    setFormModalOpen(false);
                    matContractForm.reset('nota_dinas', 'judul_pengadaan', 'nomor_spk', 'nama_vendor', 'nilai_spk');
                },
            });
            return;
        }
        matContractForm.post('/master-data/material-contracts', {
            preserveScroll: true,
            onSuccess: () => {
                setFormModalOpen(false);
                matContractForm.reset('nota_dinas', 'judul_pengadaan', 'nomor_spk', 'nama_vendor', 'nilai_spk');
            },
        });
    };

    const ulpForm = useForm({ code: '', name: '', address: '' });
    const penyulangForm = useForm({ kode: '', name: '', gardu_induk: '', ulp: master.ulps[0]?.name ?? '' });
    const [editingRuleNetwork, setEditingRuleNetwork] = useState<string | null>(null);
    const [ruleNetwork, setRuleNetwork] = useState('');
    const [ruleTiangLabel, setRuleTiangLabel] = useState('Tiang Beton');
    const [ruleKonstruksiLabel, setRuleKonstruksiLabel] = useState('Konstruksi Jaringan');
    const [ruleConductorLabel, setRuleConductorLabel] = useState('Konduktor');
    const [ruleTiangText, setRuleTiangText] = useState('');
    const [ruleKonstruksiText, setRuleKonstruksiText] = useState('');
    const [savingRule, setSavingRule] = useState(false);

    const resetRuleForm = () => {
        setEditingRuleNetwork(null);
        setRuleNetwork('');
        setRuleTiangLabel('Tiang Beton');
        setRuleKonstruksiLabel('Konstruksi Jaringan');
        setRuleConductorLabel('Konduktor');
        setRuleTiangText('');
        setRuleKonstruksiText('');
    };

    const handleEditRule = (rule: ConstructionRuleRow) => {
        setEditingRuleNetwork(rule.network);
        setRuleNetwork(rule.network);
        setRuleTiangLabel(rule.tiang_label);
        setRuleKonstruksiLabel(rule.konstruksi_label);
        setRuleConductorLabel(rule.conductor_label);
        setRuleTiangText(rule.tiang_list.join(', '));
        setRuleKonstruksiText(rule.konstruksi_list.join(', '));
        setFormModalOpen(true);
    };

    const handleSaveRule = (e: FormEvent) => {
        e.preventDefault();
        const parseList = (raw: string): string[] =>
            raw
                .split(/[\n,;]+/)
                .map((s) => s.trim())
                .filter(Boolean);
        const tiangList = parseList(ruleTiangText);
        const konstruksiList = parseList(ruleKonstruksiText);
        if (!ruleNetwork.trim() || tiangList.length === 0 || konstruksiList.length === 0) return;

        setSavingRule(true);
        router.post(
            '/master-data/construction-rules',
            {
                network: ruleNetwork.trim().toUpperCase(),
                tiang_label: ruleTiangLabel.trim() || 'Tiang Beton',
                konstruksi_label: ruleKonstruksiLabel.trim() || 'Konstruksi',
                conductor_label: ruleConductorLabel.trim() || 'Konduktor',
                tiang_list: tiangList,
                konstruksi_list: konstruksiList,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    resetRuleForm();
                    setFormModalOpen(false);
                },
                onFinish: () => setSavingRule(false),
            }
        );
    };

    const handleDeleteRule = (network: string) => {
        if (!window.confirm(`Hapus Standar Konstruksi jaringan ${network}?`)) return;
        router.delete(`/master-data/construction-rules/${encodeURIComponent(network)}`, {
            preserveScroll: true,
            onSuccess: () => {
                if (editingRuleNetwork === network) resetRuleForm();
            },
        });
    };

    const handleCreateUlp = (e: FormEvent) => {
        e.preventDefault();
        if (editingUlpId) {
            ulpForm.put(`/master-data/ulps/${editingUlpId}`, {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingUlpId(null);
                    setFormModalOpen(false);
                    ulpForm.reset();
                },
            });
            return;
        }
        ulpForm.post('/master-data/ulps', {
            preserveScroll: true,
            onSuccess: () => {
                setFormModalOpen(false);
                ulpForm.reset();
            },
        });
    };

    const handleCreatePenyulang = (e: FormEvent) => {
        e.preventDefault();
        if (editingPenyulangId) {
            penyulangForm.put(`/master-data/penyulangs/${editingPenyulangId}`, {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingPenyulangId(null);
                    setFormModalOpen(false);
                    penyulangForm.reset('kode', 'name', 'gardu_induk');
                },
            });
            return;
        }
        penyulangForm.post('/master-data/penyulangs', {
            preserveScroll: true,
            onSuccess: () => {
                setFormModalOpen(false);
                penyulangForm.reset('kode', 'name', 'gardu_induk');
            },
        });
    };

    const q = search.trim().toLowerCase();

    const filteredContracts = useMemo(
        () =>
            master.contracts.filter(
                (c) =>
                    !q ||
                    c.spk_number.toLowerCase().includes(q) ||
                    c.title.toLowerCase().includes(q) ||
                    c.vendor_name.toLowerCase().includes(q)
            ),
        [master.contracts, q]
    );

    const filteredVendors = useMemo(
        () =>
            master.vendors.filter(
                (v) =>
                    !q ||
                    v.name.toLowerCase().includes(q) ||
                    v.director.toLowerCase().includes(q)
            ),
        [master.vendors, q]
    );

    const filteredSupervisors = useMemo(
        () =>
            master.supervisors.filter(
                (s) =>
                    !q ||
                    s.name.toLowerCase().includes(q) ||
                    s.unit.toLowerCase().includes(q) ||
                    s.role.toLowerCase().includes(q)
            ),
        [master.supervisors, q]
    );

    const contractPager = usePagination(filteredContracts, 10);
    const vendorPager = usePagination(filteredVendors, 10);
    const supervisorPager = usePagination(filteredSupervisors, 10);
    const khsPager = usePagination(master.khsOverrides, 10);
    const penyulangPager = usePagination(master.penyulangs, 10);

    const handleCreateContract = (e: FormEvent) => {
        e.preventDefault();
        if (editingContractId) {
            contractForm.put(`/master-data/contracts/${editingContractId}`, {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingContractId(null);
                    setFormModalOpen(false);
                    contractForm.reset('spk_number', 'title');
                },
            });
            return;
        }
        contractForm.post('/master-data/contracts', {
            preserveScroll: true,
            onSuccess: () => {
                setFormModalOpen(false);
                contractForm.reset('spk_number', 'title');
            },
        });
    };

    const handleCreateSupervisor = (e: FormEvent) => {
        e.preventDefault();
        if (editingSupervisorId) {
            supervisorForm.put(`/master-data/supervisors/${editingSupervisorId}`, {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingSupervisorId(null);
                    setFormModalOpen(false);
                    supervisorForm.reset('name', 'role', 'nip', 'phone');
                },
            });
            return;
        }
        supervisorForm.post('/master-data/supervisors', {
            preserveScroll: true,
            onSuccess: () => {
                setFormModalOpen(false);
                supervisorForm.reset('name', 'role', 'nip', 'phone');
            },
        });
    };

    const closeFormModal = () => {
        setFormModalOpen(false);
        setEditingContractId(null);
        setEditingMatContractId(null);
        setEditingKhsId(null);
        setEditingVendorId(null);
        setEditingSupervisorId(null);
        setEditingUlpId(null);
        setEditingPenyulangId(null);
        resetRuleForm();
    };

    const openCreateModal = (mode?: 'ulp' | 'penyulang') => {
        closeFormModal();
        if (mode) setJaringanFormMode(mode);
        setFormModalOpen(true);
    };

    const handleDeleteContract = (contractId: string) => {
        if (!window.confirm('Hapus kontrak KHS ini? (Diblokir otomatis jika tertaut WO aktif)')) {
            return;
        }
        router.delete(`/master-data/contracts/${contractId}`, { preserveScroll: true });
    };

    return (
        <AppLayout
            title={activeMeta.title}
            subtitle={activeMeta.subtitle}
            moduleName="MasterData"
            searchPlaceholder={activeMeta.searchPlaceholder}
            searchValue={search}
            onSearchChange={setSearch}
            headerActions={
                activeTab === 'jaringan' ? (
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => openCreateModal('ulp')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-lowest text-xs font-semibold text-primary hover:bg-primary-container"
                        >
                            <Plus className="w-4 h-4" />
                            Tambah ULP
                        </button>
                        <button
                            type="button"
                            onClick={() => openCreateModal('penyulang')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                        >
                            <Plus className="w-4 h-4" />
                            Tambah Penyulang
                        </button>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={() => openCreateModal()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Tambah {activeMeta.title}</span>
                    </button>
                )
            }
        >
            <div className="flex flex-col gap-6">
                {/* Full-Width Clean Catalog */}
                <section className="flex flex-col gap-6">
                    <article className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                        {activeTab === 'contracts' && (
                            <>
                                <header>
                                    <h2 className="font-headline text-lg font-semibold text-on-surface">
                                        Daftar Kontrak KHS Aktif
                                    </h2>
                                    <p className="text-xs text-on-surface-variant">
                                        Klik baris untuk melihat detail pagu kontrak; penghapusan dilindungi dari WO aktif
                                    </p>
                                </header>

                                <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="border-b border-outline-variant bg-surface-low">
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">No. SPK</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Paket</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Pengadaan</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Vendor</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant">Judul Kontrak</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant text-right whitespace-nowrap">Total Pagu</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant text-right whitespace-nowrap">Sisa Pagu</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Status</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant text-right whitespace-nowrap">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-outline-variant">
                                            {contractPager.paginatedItems.map((c) => (
                                                <tr
                                                    key={c.id}
                                                    onClick={() => setDetailModal({ kind: 'contract', item: c })}
                                                    className="cursor-pointer transition-colors hover:bg-surface-low"
                                                >
                                                    <td className="py-2.5 px-3 font-mono text-primary font-semibold whitespace-nowrap">
                                                        {c.spk_number}
                                                    </td>
                                                    <td className="py-2.5 px-3 whitespace-nowrap">
                                                        <StatusBadge label={c.jenis_pekerjaan} />
                                                    </td>
                                                    <td className="py-2.5 px-3 whitespace-nowrap">
                                                        <StatusBadge label={c.tipe_pengadaan} />
                                                    </td>
                                                    <td className="py-2.5 px-3 font-semibold text-on-surface whitespace-nowrap">
                                                        {c.vendor_name}
                                                    </td>
                                                    <td className="py-2.5 px-3 text-on-surface-variant max-w-[200px] truncate" title={c.title}>
                                                        {c.title}
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right font-mono text-on-surface-variant tabular-nums whitespace-nowrap">
                                                        {formatRupiah(c.total_pagu)}
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-primary tabular-nums whitespace-nowrap">
                                                        {formatRupiah(c.sisa_pagu)}
                                                    </td>
                                                    <td className="py-2.5 px-3 whitespace-nowrap">
                                                        <StatusBadge label={c.status} dot />
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                                        <div className="inline-flex items-center gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setEditingContractId(c.id);
                                                                    contractForm.setData({
                                                                        spk_number: c.spk_number,
                                                                        title: c.title,
                                                                        vendor_id: c.vendor_id,
                                                                        jenis_pekerjaan: c.jenis_pekerjaan,
                                                                        tipe_pengadaan: c.tipe_pengadaan,
                                                                        total_pagu: String(c.total_pagu),
                                                                        valid_from: c.valid_from,
                                                                        valid_to: c.valid_to,
                                                                        supervisor_name: c.supervisor_name ?? '',
                                                                        status: c.status || 'AKTIF',
                                                                    });
                                                                    setFormModalOpen(true);
                                                                }}
                                                                aria-label={`Edit kontrak ${c.spk_number}`}
                                                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-on-surface-variant hover:bg-primary/10 hover:text-primary"
                                                            >
                                                                <Pencil className="w-3.5 h-3.5" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleDeleteContract(c.id);
                                                                }}
                                                                aria-label={`Hapus kontrak ${c.spk_number}`}
                                                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-on-surface-variant hover:bg-rose-50 hover:text-rose-700"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <PaginationBar
                                    page={contractPager.page}
                                    pageSize={contractPager.pageSize}
                                    totalItems={contractPager.totalItems}
                                    totalPages={contractPager.totalPages}
                                    startIndex={contractPager.startIndex}
                                    endIndex={contractPager.endIndex}
                                    onPageChange={contractPager.setPage}
                                    onPageSizeChange={contractPager.setPageSize}
                                />
                            </>
                        )}

                        {activeTab === 'materialContracts' && (
                            <div className="flex flex-col gap-4">
                                <header>
                                    <h2 className="font-headline text-lg font-semibold text-on-surface">
                                        Daftar Kontrak Pengadaan Material
                                    </h2>
                                    <p className="text-xs text-on-surface-variant">
                                        Nota Dinas &amp; SPK pengadaan material gudang UP3 Banten Selatan
                                    </p>
                                </header>
                                {master.materialContracts.length === 0 ? (
                                    <p className="text-xs text-on-surface-variant py-6 text-center">Belum ada kontrak pengadaan material.</p>
                                ) : (
                                    <div className="flex flex-col gap-3">
                                        {master.materialContracts.map((mc) => (
                                            <div key={mc.id} className="p-4 rounded-xl border border-outline-variant bg-surface">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <div>
                                                        <span className="font-mono text-xs font-semibold text-primary">{mc.nomor_spk}</span>
                                                        <h3 className="text-sm font-semibold text-on-surface">{mc.judul_pengadaan || mc.nota_dinas}</h3>
                                                        <p className="text-xs text-on-surface-variant">
                                                            {mc.nama_vendor} • {mc.valid_from} – {mc.valid_to}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-3">
                                                        <div className="text-right">
                                                            <span className="font-mono text-sm font-bold text-primary">{formatRupiah(mc.nilai_spk)}</span>
                                                            <div className="text-[11px] text-on-surface-variant">{mc.status}</div>
                                                        </div>
                                                        <div className="flex items-center gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => setDetailModal({ kind: 'materialContract', item: mc })}
                                                                title={`Detail ${mc.nomor_spk}`}
                                                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-outline-variant bg-surface-lowest text-on-surface-variant hover:bg-primary/10 hover:text-primary"
                                                            >
                                                                <Eye className="w-3.5 h-3.5" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setEditingMatContractId(mc.id);
                                                                    matContractForm.setData({
                                                                        nota_dinas: mc.nota_dinas ?? '',
                                                                        judul_pengadaan: mc.judul_pengadaan ?? '',
                                                                        nomor_spk: mc.nomor_spk ?? '',
                                                                        nama_vendor: mc.nama_vendor ?? '',
                                                                        nilai_spk: String(mc.nilai_spk ?? 0),
                                                                        valid_from: mc.valid_from ?? '01 Jan 2026',
                                                                        valid_to: mc.valid_to ?? '31 Des 2026',
                                                                        status: mc.status || 'AKTIF',
                                                                    });
                                                                    setFormModalOpen(true);
                                                                }}
                                                                title={`Edit ${mc.nomor_spk}`}
                                                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-outline-variant bg-surface-lowest text-primary hover:bg-primary/10"
                                                            >
                                                                <Pencil className="w-3.5 h-3.5" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    if (window.confirm(`Hapus Kontrak Material ${mc.nomor_spk}?`)) {
                                                                        router.delete(`/master-data/material-contracts/${mc.id}`, { preserveScroll: true });
                                                                    }
                                                                }}
                                                                title={`Hapus ${mc.nomor_spk}`}
                                                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-on-surface-variant hover:bg-rose-50 hover:text-rose-700"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                                {mc.items && mc.items.length > 0 && (
                                                    <div className="mt-3 overflow-x-auto border border-outline-variant rounded-lg bg-surface-lowest">
                                                        <table className="w-full text-left text-xs">
                                                            <thead>
                                                                <tr className="bg-surface-low border-b border-outline-variant">
                                                                    <th className="py-1.5 px-3">Material</th>
                                                                    <th className="py-1.5 px-3 text-right">Volume</th>
                                                                    <th className="py-1.5 px-3 text-right">Harga Satuan</th>
                                                                    <th className="py-1.5 px-3 text-right">Total</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody className="divide-y divide-outline-variant">
                                                                {mc.items.map((it) => (
                                                                    <tr key={it.id}>
                                                                        <td className="py-1.5 px-3">{it.deskripsi} ({it.satuan})</td>
                                                                        <td className="py-1.5 px-3 text-right font-mono">{it.volume}</td>
                                                                        <td className="py-1.5 px-3 text-right font-mono">{formatRupiah(it.harga_satuan)}</td>
                                                                        <td className="py-1.5 px-3 text-right font-mono font-semibold">{formatRupiah(it.total_harga)}</td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'khs' && (
                            <div className="flex flex-col gap-4">
                                <header>
                                    <h2 className="font-headline text-lg font-semibold text-on-surface">
                                        Master Harga Satuan KHS (Jasa &amp; Konstruksi)
                                    </h2>
                                    <p className="text-xs text-on-surface-variant">
                                        Katalog override tarif satuan KHS untuk perhitungan RAB Jasa Work Order
                                    </p>
                                </header>
                                <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="border-b border-outline-variant bg-surface-low">
                                                <th className="py-2.5 px-3 whitespace-nowrap">Kode Item</th>
                                                <th className="py-2.5 px-3 whitespace-nowrap">Paket</th>
                                                <th className="py-2.5 px-3 whitespace-nowrap">Seksi</th>
                                                <th className="py-2.5 px-3">Uraian Pekerjaan</th>
                                                <th className="py-2.5 px-3 whitespace-nowrap">Satuan</th>
                                                <th className="py-2.5 px-3 whitespace-nowrap">Tahun</th>
                                                <th className="py-2.5 px-3 text-right whitespace-nowrap">Harga Satuan</th>
                                                <th className="py-2.5 px-3 text-right whitespace-nowrap">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-outline-variant">
                                            {khsPager.paginatedItems.map((k) => (
                                                <tr key={k.id} onClick={() => setDetailModal({ kind: 'khs', item: k })} className="cursor-pointer hover:bg-surface-low">
                                                    <td className="py-2.5 px-3 font-mono font-semibold text-primary whitespace-nowrap">{k.kode}</td>
                                                    <td className="py-2.5 px-3 whitespace-nowrap"><StatusBadge label={k.paket} /></td>
                                                    <td className="py-2.5 px-3 whitespace-nowrap"><StatusBadge label={k.section} /></td>
                                                    <td className="py-2.5 px-3 text-on-surface">{k.desc}</td>
                                                    <td className="py-2.5 px-3 font-mono text-on-surface-variant whitespace-nowrap">{k.sat}</td>
                                                    <td className="py-2.5 px-3 font-mono text-on-surface-variant whitespace-nowrap">{k.tahun_berlaku ?? '-'}</td>
                                                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-on-surface whitespace-nowrap">
                                                        {formatRupiah(k.harga_satuan)}
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                                        <div className="inline-flex items-center gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setEditingKhsId(k.id);
                                                                    khsForm.setData({
                                                                        id: k.id,
                                                                        paket: k.paket,
                                                                        section: k.section,
                                                                        kode: k.kode,
                                                                        desc: k.desc,
                                                                        sat: k.sat,
                                                                        harga_satuan: String(k.harga_satuan),
                                                                        tahun_berlaku: k.tahun_berlaku ?? '2026',
                                                                    });
                                                                    setFormModalOpen(true);
                                                                }}
                                                                title={`Edit tarif ${k.kode}`}
                                                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-on-surface-variant hover:bg-primary/10 hover:text-primary"
                                                            >
                                                                <Pencil className="w-3.5 h-3.5" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    if (window.confirm(`Hapus tarif KHS ${k.kode}?`)) {
                                                                        router.delete(`/master-data/khs/${k.id}`, { preserveScroll: true });
                                                                    }
                                                                }}
                                                                title={`Hapus tarif ${k.kode}`}
                                                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-on-surface-variant hover:bg-rose-50 hover:text-rose-700"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                            {master.khsOverrides.length === 0 && (
                                                <tr>
                                                    <td colSpan={8} className="py-8 text-center text-on-surface-variant">
                                                        Belum ada tarif override KHS. Tambahkan melalui formulir di sebelah kanan.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                                <PaginationBar
                                    page={khsPager.page}
                                    pageSize={khsPager.pageSize}
                                    totalItems={khsPager.totalItems}
                                    totalPages={khsPager.totalPages}
                                    startIndex={khsPager.startIndex}
                                    endIndex={khsPager.endIndex}
                                    onPageChange={khsPager.setPage}
                                    onPageSizeChange={khsPager.setPageSize}
                                />
                            </div>
                        )}

                        {activeTab === 'vendors' && (
                            <>
                                <header>
                                    <h2 className="font-headline text-lg font-semibold text-on-surface">
                                        Daftar Vendor Pelaksana
                                    </h2>
                                    <p className="text-xs text-on-surface-variant">
                                        Mitra pelaksana konstruksi JTM, JTR, Gardu, dan Tiang Beton UP3 Banten Selatan
                                    </p>
                                </header>
                                <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="border-b border-outline-variant bg-surface-low">
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Nama Vendor</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Direktur</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Telepon</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Email</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Paket KHS</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Berlaku s/d</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Status</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant text-right whitespace-nowrap">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-outline-variant">
                                            {vendorPager.paginatedItems.map((v) => (
                                                <tr key={v.id} onClick={() => setDetailModal({ kind: 'vendor', item: v })} className="cursor-pointer hover:bg-surface-low">
                                                    <td className="py-2.5 px-3 font-semibold text-on-surface whitespace-nowrap">{v.name}</td>
                                                    <td className="py-2.5 px-3 text-on-surface whitespace-nowrap">{v.director}</td>
                                                    <td className="py-2.5 px-3 font-mono text-on-surface-variant whitespace-nowrap">{v.phone}</td>
                                                    <td className="py-2.5 px-3 text-on-surface-variant whitespace-nowrap">{v.email}</td>
                                                    <td className="py-2.5 px-3">
                                                        <div className="flex flex-wrap gap-1">
                                                            {(v.jenis_pekerjaan ?? []).map((jp) => (
                                                                <StatusBadge key={jp} label={jp} />
                                                            ))}
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 px-3 font-mono text-on-surface-variant whitespace-nowrap">{v.valid_to}</td>
                                                    <td className="py-2.5 px-3 whitespace-nowrap">
                                                        <StatusBadge label={v.status} dot />
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                                        <div className="inline-flex items-center gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setEditingVendorId(v.id);
                                                                    vendorForm.setData({
                                                                        name: v.name,
                                                                        director: v.director,
                                                                        phone: v.phone,
                                                                        email: v.email,
                                                                        address: v.address ?? 'UP3 Banten Selatan',
                                                                        jenis_pekerjaan: v.jenis_pekerjaan ?? ['Paket 1'],
                                                                        valid_to: v.valid_to ?? '31 Des 2026',
                                                                        status: v.status || 'AKTIF',
                                                                    });
                                                                    setFormModalOpen(true);
                                                                }}
                                                                title={`Edit vendor ${v.name}`}
                                                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-on-surface-variant hover:bg-primary/10 hover:text-primary"
                                                            >
                                                                <Pencil className="w-3.5 h-3.5" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    if (window.confirm(`Hapus Mitra Vendor ${v.name}?`)) {
                                                                        router.delete(`/master-data/vendors/${v.id}`, { preserveScroll: true });
                                                                    }
                                                                }}
                                                                title={`Hapus vendor ${v.name}`}
                                                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-on-surface-variant hover:bg-rose-50 hover:text-rose-700"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <PaginationBar
                                    page={vendorPager.page}
                                    pageSize={vendorPager.pageSize}
                                    totalItems={vendorPager.totalItems}
                                    totalPages={vendorPager.totalPages}
                                    startIndex={vendorPager.startIndex}
                                    endIndex={vendorPager.endIndex}
                                    onPageChange={vendorPager.setPage}
                                    onPageSizeChange={vendorPager.setPageSize}
                                />
                            </>
                        )}

                        {activeTab === 'supervisors' && (
                            <>
                                <header>
                                    <h2 className="font-headline text-lg font-semibold text-on-surface">
                                        Daftar Pengawas Lapangan
                                    </h2>
                                    <p className="text-xs text-on-surface-variant">
                                        Pengawas 1 (UP3) dan Pengawas 2 (ULP) untuk verifikasi TUG-9, Closeout, dan TUG-10
                                    </p>
                                </header>
                                <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                                    <table className="w-full text-left border-collapse text-xs">
                                        <thead>
                                            <tr className="border-b border-outline-variant bg-surface-low">
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Nama Pengawas</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">NIP</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Jabatan</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Kategori</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Unit Kerja</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant whitespace-nowrap">Status</th>
                                                <th className="py-2.5 px-3 font-semibold text-on-surface-variant text-right whitespace-nowrap">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-outline-variant">
                                            {supervisorPager.paginatedItems.map((s) => (
                                                <tr key={s.id} onClick={() => setDetailModal({ kind: 'supervisor', item: s })} className="cursor-pointer hover:bg-surface-low">
                                                    <td className="py-2.5 px-3 font-semibold text-on-surface whitespace-nowrap">{s.name}</td>
                                                    <td className="py-2.5 px-3 font-mono text-on-surface-variant whitespace-nowrap">{s.nip ?? '-'}</td>
                                                    <td className="py-2.5 px-3 text-on-surface whitespace-nowrap">{s.role}</td>
                                                    <td className="py-2.5 px-3 whitespace-nowrap">
                                                        <StatusBadge label={s.category} />
                                                    </td>
                                                    <td className="py-2.5 px-3 text-on-surface-variant whitespace-nowrap">{s.unit}</td>
                                                    <td className="py-2.5 px-3 whitespace-nowrap">
                                                        <StatusBadge label={s.status} dot />
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                                        <div className="inline-flex items-center gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setEditingSupervisorId(s.id);
                                                                    supervisorForm.setData({
                                                                        name: s.name,
                                                                        role: s.role,
                                                                        category: s.category,
                                                                        unit: s.unit,
                                                                        nip: s.nip ?? '',
                                                                        phone: s.phone ?? '',
                                                                        status: s.status || 'AKTIF',
                                                                    });
                                                                    setFormModalOpen(true);
                                                                }}
                                                                title={`Edit pengawas ${s.name}`}
                                                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-on-surface-variant hover:bg-primary/10 hover:text-primary"
                                                            >
                                                                <Pencil className="w-3.5 h-3.5" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    if (window.confirm(`Hapus Pengawas ${s.name}?`)) {
                                                                        router.delete(`/master-data/supervisors/${s.id}`, { preserveScroll: true });
                                                                    }
                                                                }}
                                                                title={`Hapus pengawas ${s.name}`}
                                                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-on-surface-variant hover:bg-rose-50 hover:text-rose-700"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <PaginationBar
                                    page={supervisorPager.page}
                                    pageSize={supervisorPager.pageSize}
                                    totalItems={supervisorPager.totalItems}
                                    totalPages={supervisorPager.totalPages}
                                    startIndex={supervisorPager.startIndex}
                                    endIndex={supervisorPager.endIndex}
                                    onPageChange={supervisorPager.setPage}
                                    onPageSizeChange={supervisorPager.setPageSize}
                                />
                            </>
                        )}

                        {activeTab === 'jaringan' && (
                            <div className="flex flex-col gap-6">
                                <div>
                                    <h2 className="font-headline text-lg font-semibold text-on-surface mb-3">
                                        Daftar ULP Jajaran
                                    </h2>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {master.ulps.map((u) => (
                                            <div
                                                key={u.id}
                                                onClick={() => setDetailModal({ kind: 'ulp', item: u })}
                                                className="p-4 rounded-lg bg-surface border border-outline-variant cursor-pointer hover:border-primary/50 transition-colors"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <div>
                                                        <span className="font-semibold text-sm text-on-surface">{u.name}</span>
                                                        <span className="ml-2 font-mono text-xs text-primary">{u.code}</span>
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setJaringanFormMode('ulp');
                                                                setEditingUlpId(u.id);
                                                                ulpForm.setData({
                                                                    code: u.code ?? '',
                                                                    name: u.name,
                                                                    address: u.address ?? '',
                                                                });
                                                                setFormModalOpen(true);
                                                            }}
                                                            title={`Edit ${u.name}`}
                                                            className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-on-surface-variant hover:bg-primary/10 hover:text-primary"
                                                        >
                                                            <Pencil className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                if (window.confirm(`Hapus ULP ${u.name}?`)) {
                                                                    router.delete(`/master-data/ulps/${u.id}`, { preserveScroll: true });
                                                                }
                                                            }}
                                                            title={`Hapus ${u.name}`}
                                                            className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-on-surface-variant hover:bg-rose-50 hover:text-rose-700"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </div>
                                                <p className="text-xs text-on-surface-variant mt-1">{u.address}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <h2 className="font-headline text-lg font-semibold text-on-surface mb-3">
                                        Daftar Penyulang 20kV
                                    </h2>
                                    <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                                        <table className="w-full text-left border-collapse">
                                            <thead>
                                                <tr className="border-b border-outline-variant bg-surface-low">
                                                    <th className="py-2 px-4 text-xs font-semibold text-on-surface-variant">Kode</th>
                                                    <th className="py-2 px-4 text-xs font-semibold text-on-surface-variant">Nama Penyulang</th>
                                                    <th className="py-2 px-4 text-xs font-semibold text-on-surface-variant">Gardu Induk</th>
                                                    <th className="py-2 px-4 text-xs font-semibold text-on-surface-variant">ULP</th>
                                                    <th className="py-2 px-4 text-xs font-semibold text-on-surface-variant text-right">Aksi</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-outline-variant">
                                                {penyulangPager.paginatedItems.map((p) => (
                                                    <tr
                                                        key={p.id}
                                                        onClick={() => setDetailModal({ kind: 'penyulang', item: p })}
                                                        className="cursor-pointer hover:bg-surface-low"
                                                    >
                                                        <td className="py-2.5 px-4 font-mono text-xs text-primary">{p.kode}</td>
                                                        <td className="py-2.5 px-4 text-sm font-semibold text-on-surface">{p.name}</td>
                                                        <td className="py-2.5 px-4 text-xs text-on-surface-variant">{p.gardu_induk}</td>
                                                        <td className="py-2.5 px-4 text-xs text-on-surface">{p.ulp}</td>
                                                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                                            <div className="inline-flex items-center gap-1">
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setJaringanFormMode('penyulang');
                                                                        setEditingPenyulangId(p.id);
                                                                        penyulangForm.setData({
                                                                            kode: p.kode ?? '',
                                                                            name: p.name,
                                                                            gardu_induk: p.gardu_induk ?? '',
                                                                            ulp: p.ulp ?? '',
                                                                        });
                                                                        setFormModalOpen(true);
                                                                    }}
                                                                    title={`Edit penyulang ${p.name}`}
                                                                    className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-on-surface-variant hover:bg-primary/10 hover:text-primary"
                                                                >
                                                                    <Pencil className="w-3.5 h-3.5" />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        if (window.confirm(`Hapus Penyulang ${p.name}?`)) {
                                                                            router.delete(`/master-data/penyulangs/${p.id}`, { preserveScroll: true });
                                                                        }
                                                                    }}
                                                                    title={`Hapus penyulang ${p.name}`}
                                                                    className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-on-surface-variant hover:bg-rose-50 hover:text-rose-700"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    <PaginationBar
                                        page={penyulangPager.page}
                                        pageSize={penyulangPager.pageSize}
                                        totalItems={penyulangPager.totalItems}
                                        totalPages={penyulangPager.totalPages}
                                        startIndex={penyulangPager.startIndex}
                                        endIndex={penyulangPager.endIndex}
                                        onPageChange={penyulangPager.setPage}
                                        onPageSizeChange={penyulangPager.setPageSize}
                                    />
                                </div>
                            </div>
                        )}

                        {activeTab === 'standar' && (
                            <div className="flex flex-col gap-4">
                                <header>
                                    <h2 className="font-headline text-lg font-semibold text-on-surface">
                                        Standar Konstruksi Jaringan (JTM &amp; JTR)
                                    </h2>
                                    <p className="text-xs text-on-surface-variant">
                                        Referensi pilihan tiang dan tipe konstruksi pada form Survey &amp; kalkulasi RAB
                                    </p>
                                </header>
                                {master.constructionRules.map((rule) => (
                                    <div
                                        key={rule.network}
                                        className={`p-4 rounded-lg border flex flex-col gap-3 transition-colors ${
                                            editingRuleNetwork === rule.network
                                                ? 'bg-primary-container/35 border-primary'
                                                : 'bg-surface border-outline-variant'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <span className="font-headline text-base font-semibold text-primary uppercase">
                                                    Jaringan {rule.network}
                                                </span>
                                                <p className="text-[11px] text-on-surface-variant mt-0.5">
                                                    {rule.tiang_label} · {rule.konstruksi_label} · {rule.conductor_label}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <span className="text-xs text-on-surface-variant mr-1">
                                                    {rule.tiang_list.length} tiang • {rule.konstruksi_list.length} konstruksi
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleEditRule(rule)}
                                                    title={`Edit standar ${rule.network}`}
                                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-outline-variant bg-surface-lowest text-xs font-semibold text-primary hover:bg-primary/10"
                                                >
                                                    <Pencil className="w-3.5 h-3.5" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteRule(rule.network)}
                                                    title={`Hapus standar ${rule.network}`}
                                                    className="inline-flex items-center justify-center w-7 h-7 rounded-md text-on-surface-variant hover:bg-rose-50 hover:text-rose-700"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                        <div className="flex flex-col gap-2">
                                            <div className="flex flex-wrap gap-1.5 items-center">
                                                <span className="text-[10px] font-bold uppercase text-outline mr-1">Tipe Tiang:</span>
                                                {rule.tiang_list.map((t) => (
                                                    <span
                                                        key={t}
                                                        className="px-2.5 py-1 rounded-md bg-primary text-on-primary font-mono text-xs"
                                                    >
                                                        {t}
                                                    </span>
                                                ))}
                                            </div>
                                            <div className="flex flex-wrap gap-1.5 items-center">
                                                <span className="text-[10px] font-bold uppercase text-outline mr-1">Konstruksi:</span>
                                                {rule.konstruksi_list.map((k) => (
                                                    <span
                                                        key={k}
                                                        className="px-2 py-1 rounded-md bg-surface-lowest border border-outline-variant text-xs text-on-surface font-mono"
                                                    >
                                                        {k}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </article>
                </section>
            </div>

            {/* Clean Detail Inspector Modal */}
            {detailModal && (
                <MasterDetailModal
                    detail={detailModal}
                    onClose={() => setDetailModal(null)}
                    onEdit={() => {
                        const d = detailModal;
                        setDetailModal(null);
                        if (d.kind === 'contract') {
                            const c = master.contracts.find((x) => x.id === d.item.id);
                            if (c) {
                                setEditingContractId(c.id);
                                contractForm.setData({
                                    spk_number: c.spk_number,
                                    title: c.title,
                                    vendor_id: c.vendor_id,
                                    jenis_pekerjaan: c.jenis_pekerjaan,
                                    tipe_pengadaan: c.tipe_pengadaan,
                                    total_pagu: String(c.total_pagu),
                                    valid_from: c.valid_from,
                                    valid_to: c.valid_to,
                                    supervisor_name: c.supervisor_name ?? '',
                                    status: c.status || 'AKTIF',
                                });
                                setFormModalOpen(true);
                            }
                        } else if (d.kind === 'materialContract') {
                            setEditingMatContractId(d.item.id);
                            matContractForm.setData({
                                nota_dinas: d.item.nota_dinas ?? '',
                                judul_pengadaan: d.item.judul_pengadaan ?? '',
                                nomor_spk: d.item.nomor_spk ?? '',
                                nama_vendor: d.item.nama_vendor ?? '',
                                nilai_spk: String(d.item.nilai_spk ?? 0),
                                valid_from: d.item.valid_from ?? '01 Jan 2026',
                                valid_to: d.item.valid_to ?? '31 Des 2026',
                                status: d.item.status || 'AKTIF',
                            });
                            setFormModalOpen(true);
                        } else if (d.kind === 'khs') {
                            setEditingKhsId(d.item.id);
                            khsForm.setData({
                                id: d.item.id,
                                paket: d.item.paket,
                                section: d.item.section,
                                kode: d.item.kode,
                                desc: d.item.desc,
                                sat: d.item.sat,
                                harga_satuan: String(d.item.harga_satuan),
                                tahun_berlaku: d.item.tahun_berlaku ?? '2026',
                            });
                            setFormModalOpen(true);
                        } else if (d.kind === 'vendor') {
                            setEditingVendorId(d.item.id);
                            vendorForm.setData({
                                name: d.item.name,
                                director: d.item.director,
                                phone: d.item.phone,
                                email: d.item.email,
                                address: d.item.address ?? 'UP3 Banten Selatan',
                                jenis_pekerjaan: d.item.jenis_pekerjaan ?? ['Paket 1'],
                                valid_to: d.item.valid_to ?? '31 Des 2026',
                                status: d.item.status || 'AKTIF',
                            });
                            setFormModalOpen(true);
                        } else if (d.kind === 'supervisor') {
                            setEditingSupervisorId(d.item.id);
                            supervisorForm.setData({
                                name: d.item.name,
                                role: d.item.role,
                                category: d.item.category,
                                unit: d.item.unit,
                                nip: d.item.nip ?? '',
                                phone: d.item.phone ?? '',
                                status: d.item.status || 'AKTIF',
                            });
                            setFormModalOpen(true);
                        } else if (d.kind === 'ulp') {
                            setJaringanFormMode('ulp');
                            setEditingUlpId(d.item.id);
                            ulpForm.setData({
                                code: d.item.code ?? '',
                                name: d.item.name,
                                address: d.item.address ?? '',
                            });
                            setFormModalOpen(true);
                        } else if (d.kind === 'penyulang') {
                            setJaringanFormMode('penyulang');
                            setEditingPenyulangId(d.item.id);
                            penyulangForm.setData({
                                kode: d.item.kode ?? '',
                                name: d.item.name,
                                gardu_induk: d.item.gardu_induk ?? '',
                                ulp: d.item.ulp ?? '',
                            });
                            setFormModalOpen(true);
                        } else if (d.kind === 'standar') {
                            handleEditRule(d.item);
                        }
                    }}
                    onDelete={() => {
                        const d = detailModal;
                        setDetailModal(null);
                        if (d.kind === 'contract') handleDeleteContract(d.item.id);
                        else if (d.kind === 'materialContract' && window.confirm(`Hapus Kontrak Material ${d.item.nomor_spk}?`)) {
                            router.delete(`/master-data/material-contracts/${d.item.id}`, { preserveScroll: true });
                        } else if (d.kind === 'khs' && window.confirm(`Hapus tarif KHS ${d.item.kode}?`)) {
                            router.delete(`/master-data/khs/${d.item.id}`, { preserveScroll: true });
                        } else if (d.kind === 'vendor' && window.confirm(`Hapus Mitra Vendor ${d.item.name}?`)) {
                            router.delete(`/master-data/vendors/${d.item.id}`, { preserveScroll: true });
                        } else if (d.kind === 'supervisor' && window.confirm(`Hapus Pengawas ${d.item.name}?`)) {
                            router.delete(`/master-data/supervisors/${d.item.id}`, { preserveScroll: true });
                        } else if (d.kind === 'ulp' && window.confirm(`Hapus ULP ${d.item.name}?`)) {
                            router.delete(`/master-data/ulps/${d.item.id}`, { preserveScroll: true });
                        } else if (d.kind === 'penyulang' && window.confirm(`Hapus Penyulang ${d.item.name}?`)) {
                            router.delete(`/master-data/penyulangs/${d.item.id}`, { preserveScroll: true });
                        } else if (d.kind === 'standar') {
                            handleDeleteRule(d.item.network);
                        }
                    }}
                />
            )}

            {/* Create / Edit Modal */}
            {formModalOpen && (() => {
                const modalTitle =
                    activeTab === 'standar'
                        ? editingRuleNetwork
                            ? `Edit Standar Konstruksi (${editingRuleNetwork})`
                            : 'Tambah Standar Konstruksi Baru'
                        : activeTab === 'vendors'
                          ? editingVendorId
                              ? 'Edit Mitra Vendor'
                              : 'Tambah Mitra Vendor Baru'
                          : activeTab === 'materialContracts'
                            ? editingMatContractId
                                ? 'Edit Kontrak Material'
                                : 'Tambah Kontrak Material Baru'
                            : activeTab === 'jaringan'
                              ? jaringanFormMode === 'ulp'
                                  ? editingUlpId
                                      ? 'Edit Data ULP'
                                      : 'Tambah ULP Baru'
                                  : editingPenyulangId
                                    ? 'Edit Penyulang 20kV'
                                    : 'Tambah Penyulang 20kV Baru'
                              : activeTab === 'khs'
                                ? editingKhsId
                                    ? 'Edit Harga Satuan KHS'
                                    : 'Tambah Harga Satuan KHS'
                                : activeTab === 'supervisors'
                                  ? editingSupervisorId
                                      ? 'Edit Data Pengawas'
                                      : 'Tambah Pengawas Baru'
                                  : editingContractId
                                    ? 'Edit Kontrak KHS'
                                    : 'Tambah Kontrak KHS Baru';

                return (
                <div className="fixed inset-0 z-40 bg-on-surface/50 overflow-y-auto p-3 sm:p-5 flex items-start justify-center">
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-lg my-6 shadow-xl overflow-hidden"
                    >
                        <div className="flex items-center justify-between px-6 py-4 bg-primary text-on-primary">
                            <h2 className="font-headline text-base font-bold">{modalTitle}</h2>
                            <button
                                type="button"
                                onClick={closeFormModal}
                                aria-label="Tutup form"
                                className="p-1 rounded-lg text-on-primary/80 hover:text-on-primary hover:bg-on-primary/15"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="p-6 flex flex-col gap-4">
                        {activeTab === 'standar' ? (
                                <form onSubmit={handleSaveRule} className="flex flex-col gap-3">
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                                            Jenis Jaringan (Kode Unik) *
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Contoh: JTM, JTR, SKTM, GARDU"
                                            value={ruleNetwork}
                                            onChange={(e) => setRuleNetwork(e.target.value)}
                                            disabled={Boolean(editingRuleNetwork)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono uppercase disabled:bg-surface disabled:text-on-surface-variant"
                                            required
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                                                Label Tiang *
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="Tiang Beton TM"
                                                value={ruleTiangLabel}
                                                onChange={(e) => setRuleTiangLabel(e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-xs"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                                                Label Konstruksi *
                                            </label>
                                            <input
                                                type="text"
                                                placeholder="Konstruksi SUTM"
                                                value={ruleKonstruksiLabel}
                                                onChange={(e) => setRuleKonstruksiLabel(e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-xs"
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                                            Label Konduktor *
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Contoh: Konduktor A3CS / NFA2X"
                                            value={ruleConductorLabel}
                                            onChange={(e) => setRuleConductorLabel(e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-xs"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                                            Daftar Tipe Tiang (pisahkan koma) *
                                        </label>
                                        <textarea
                                            rows={3}
                                            placeholder="12m 200daN, 12m 350daN, 13m 350daN"
                                            value={ruleTiangText}
                                            onChange={(e) => setRuleTiangText(e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-xs font-mono"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                                            Daftar Kode Konstruksi (pisahkan koma) *
                                        </label>
                                        <textarea
                                            rows={3}
                                            placeholder="TM-1, TM-2, TM-4, TM-8, GTT"
                                            value={ruleKonstruksiText}
                                            onChange={(e) => setRuleKonstruksiText(e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-xs font-mono"
                                            required
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={savingRule}
                                        className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover disabled:opacity-60 mt-1"
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>{savingRule ? 'Menyimpan...' : editingRuleNetwork ? 'Simpan Perubahan' : 'Simpan Standar Konstruksi'}</span>
                                    </button>
                                </form>
                        ) : activeTab === 'vendors' ? (
                                <form onSubmit={handleCreateVendor} className="flex flex-col gap-3">
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Nama Perusahaan Vendor *</label>
                                        <input
                                            type="text"
                                            placeholder="mis. PT. HILMAN PRIMA PERKASA"
                                            value={vendorForm.data.name}
                                            onChange={(e) => vendorForm.setData('name', e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Nama Direktur / PIC *</label>
                                        <input
                                            type="text"
                                            placeholder="Nama penanggung jawab vendor"
                                            value={vendorForm.data.director}
                                            onChange={(e) => vendorForm.setData('director', e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                            required
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Nomor Telepon *</label>
                                            <input
                                                type="text"
                                                placeholder="0812-xxxx-xxxx"
                                                value={vendorForm.data.phone}
                                                onChange={(e) => vendorForm.setData('phone', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Email Resmi *</label>
                                            <input
                                                type="email"
                                                placeholder="admin@vendor.co.id"
                                                value={vendorForm.data.email}
                                                onChange={(e) => vendorForm.setData('email', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Alamat Kantor</label>
                                        <input
                                            type="text"
                                            placeholder="Alamat kantor vendor"
                                            value={vendorForm.data.address}
                                            onChange={(e) => vendorForm.setData('address', e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                        />
                                    </div>
                                    <div>
                                        <span className="block text-[11px] font-semibold text-on-surface-variant mb-1.5">Paket KHS yang Dikuasai *</span>
                                        <div className="flex flex-wrap gap-2">
                                            {(['Paket 1', 'Paket 2', 'Tiang'] as const).map((pkt) => {
                                                const checked = vendorForm.data.jenis_pekerjaan.includes(pkt);
                                                return (
                                                    <label
                                                        key={pkt}
                                                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                                                            checked
                                                                ? 'bg-primary-container border-primary text-primary'
                                                                : 'bg-surface border-outline-variant text-on-surface-variant'
                                                        }`}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={checked}
                                                            onChange={(e) => {
                                                                const next = e.target.checked
                                                                    ? [...vendorForm.data.jenis_pekerjaan, pkt]
                                                                    : vendorForm.data.jenis_pekerjaan.filter((x) => x !== pkt);
                                                                vendorForm.setData('jenis_pekerjaan', next.length > 0 ? next : [pkt]);
                                                            }}
                                                            className="accent-primary"
                                                        />
                                                        {pkt}
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                    <div className={`grid gap-3 ${editingVendorId ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Berlaku Sampai</label>
                                            <input
                                                type="text"
                                                placeholder="31 Des 2026"
                                                value={vendorForm.data.valid_to}
                                                onChange={(e) => vendorForm.setData('valid_to', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                            />
                                        </div>
                                        {editingVendorId && (
                                            <div>
                                                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Status</label>
                                                <select
                                                    value={vendorForm.data.status}
                                                    onChange={(e) => vendorForm.setData('status', e.target.value)}
                                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                                >
                                                    <option value="AKTIF">AKTIF</option>
                                                    <option value="NONAKTIF">NONAKTIF</option>
                                                </select>
                                            </div>
                                        )}
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={vendorForm.processing}
                                        className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover disabled:opacity-60 mt-1"
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>{editingVendorId ? 'Simpan Perubahan' : 'Simpan Mitra Vendor'}</span>
                                    </button>
                                </form>
                        ) : activeTab === 'materialContracts' ? (
                                <form onSubmit={handleCreateMatContract} className="flex flex-col gap-3">
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Nomor Nota Dinas *</label>
                                            <input
                                                type="text"
                                                placeholder="ND-001/LOG/2026"
                                                value={matContractForm.data.nota_dinas}
                                                onChange={(e) => matContractForm.setData('nota_dinas', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Nomor SPK Pengadaan *</label>
                                            <input
                                                type="text"
                                                placeholder="001.SPK/DAN/2026"
                                                value={matContractForm.data.nomor_spk}
                                                onChange={(e) => matContractForm.setData('nomor_spk', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono"
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Judul Pengadaan Material *</label>
                                        <input
                                            type="text"
                                            placeholder="Pengadaan Konduktor & Trafo Distribusi"
                                            value={matContractForm.data.judul_pengadaan}
                                            onChange={(e) => matContractForm.setData('judul_pengadaan', e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                            required
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Nama Pabrikan / Vendor *</label>
                                            <input
                                                type="text"
                                                placeholder="PT. Pabrikan Material"
                                                value={matContractForm.data.nama_vendor}
                                                onChange={(e) => matContractForm.setData('nama_vendor', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Nilai SPK (Rp) *</label>
                                            <input
                                                type="number"
                                                min={0}
                                                placeholder="500000000"
                                                value={matContractForm.data.nilai_spk}
                                                onChange={(e) => matContractForm.setData('nilai_spk', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono"
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Berlaku Dari</label>
                                            <input
                                                type="text"
                                                placeholder="01 Jan 2026"
                                                value={matContractForm.data.valid_from}
                                                onChange={(e) => matContractForm.setData('valid_from', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Berlaku Sampai</label>
                                            <input
                                                type="text"
                                                placeholder="31 Des 2026"
                                                value={matContractForm.data.valid_to}
                                                onChange={(e) => matContractForm.setData('valid_to', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                            />
                                        </div>
                                    </div>
                                    {editingMatContractId && (
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Status Kontrak</label>
                                            <select
                                                value={matContractForm.data.status}
                                                onChange={(e) => matContractForm.setData('status', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                            >
                                                <option value="AKTIF">AKTIF</option>
                                                <option value="SELESAI">SELESAI</option>
                                                <option value="NONAKTIF">NONAKTIF</option>
                                            </select>
                                        </div>
                                    )}
                                    <button
                                        type="submit"
                                        disabled={matContractForm.processing}
                                        className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover disabled:opacity-60 mt-1"
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>{editingMatContractId ? 'Simpan Perubahan' : 'Simpan Kontrak Material'}</span>
                                    </button>
                                </form>
                        ) : activeTab === 'jaringan' ? (
                            jaringanFormMode === 'ulp' ? (
                                <form onSubmit={handleCreateUlp} className="flex flex-col gap-3">
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Kode ULP *</label>
                                        <input type="text" placeholder="mis. ULP-RKS" value={ulpForm.data.code} onChange={(e) => ulpForm.setData('code', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono" required />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Nama ULP *</label>
                                        <input type="text" placeholder="mis. ULP Rangkasbitung" value={ulpForm.data.name} onChange={(e) => ulpForm.setData('name', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm" required />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Alamat Kantor ULP</label>
                                        <input type="text" placeholder="Alamat lengkap ULP" value={ulpForm.data.address} onChange={(e) => ulpForm.setData('address', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm" />
                                    </div>
                                    <button type="submit" disabled={ulpForm.processing} className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-primary text-on-primary text-sm font-semibold mt-1">
                                        <Plus className="w-4 h-4" /> {editingUlpId ? 'Simpan Perubahan' : 'Simpan ULP'}
                                    </button>
                                </form>
                            ) : (
                                <form onSubmit={handleCreatePenyulang} className="flex flex-col gap-3">
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Kode Penyulang *</label>
                                        <input type="text" placeholder="mis. PYL-RKS-01" value={penyulangForm.data.kode} onChange={(e) => penyulangForm.setData('kode', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono" required />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Nama Penyulang *</label>
                                        <input type="text" placeholder="mis. Penyulang Kalanganyar" value={penyulangForm.data.name} onChange={(e) => penyulangForm.setData('name', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm" required />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Gardu Induk</label>
                                        <input type="text" placeholder="mis. GI Rangkasbitung" value={penyulangForm.data.gardu_induk} onChange={(e) => penyulangForm.setData('gardu_induk', e.target.value)} className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm" />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">ULP Pengelola</label>
                                        <select
                                            value={penyulangForm.data.ulp}
                                            onChange={(e) => penyulangForm.setData('ulp', e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                        >
                                            <option value="">-- Pilih ULP Pengelola --</option>
                                            {master.ulps.map((u) => (
                                                <option key={u.id} value={u.name}>
                                                    {u.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <button type="submit" disabled={penyulangForm.processing} className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-primary text-on-primary text-sm font-semibold mt-1">
                                        <Plus className="w-4 h-4" /> {editingPenyulangId ? 'Simpan Perubahan' : 'Simpan Penyulang'}
                                    </button>
                                </form>
                            )
                        ) : activeTab === 'khs' ? (
                                <form onSubmit={handleSaveKhs} className="flex flex-col gap-3">
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Kategori Paket *</label>
                                            <select
                                                value={khsForm.data.paket}
                                                onChange={(e) => khsForm.setData('paket', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                            >
                                                <option value="Paket 1">Paket 1</option>
                                                <option value="Paket 2">Paket 2</option>
                                                <option value="Tiang">Tiang</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Seksi *</label>
                                            <input
                                                type="text"
                                                placeholder="JTM / JTR / Gardu"
                                                value={khsForm.data.section}
                                                onChange={(e) => khsForm.setData('section', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Kode Item KHS *</label>
                                        <input
                                            type="text"
                                            placeholder="mis. KHS-JTM-01"
                                            value={khsForm.data.kode}
                                            onChange={(e) => khsForm.setData('kode', e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Uraian Pekerjaan *</label>
                                        <input
                                            type="text"
                                            placeholder="Penarikan & Pengencangan Konduktor A3CS..."
                                            value={khsForm.data.desc}
                                            onChange={(e) => khsForm.setData('desc', e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                            required
                                        />
                                    </div>
                                    <div className="grid grid-cols-3 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Satuan *</label>
                                            <input
                                                type="text"
                                                placeholder="kms / set"
                                                value={khsForm.data.sat}
                                                onChange={(e) => khsForm.setData('sat', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Tahun Berlaku</label>
                                            <input
                                                type="text"
                                                placeholder="2026"
                                                value={khsForm.data.tahun_berlaku}
                                                onChange={(e) => khsForm.setData('tahun_berlaku', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Harga Satuan (Rp) *</label>
                                            <input
                                                type="number"
                                                min={0}
                                                placeholder="1500000"
                                                value={khsForm.data.harga_satuan}
                                                onChange={(e) => khsForm.setData('harga_satuan', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono"
                                                required
                                            />
                                        </div>
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={khsForm.processing}
                                        className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover transition-colors disabled:opacity-60 mt-1"
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>{editingKhsId ? 'Simpan Perubahan' : 'Simpan Tarif KHS'}</span>
                                    </button>
                                </form>
                        ) : activeTab === 'supervisors' ? (
                                <form onSubmit={handleCreateSupervisor} className="flex flex-col gap-3">
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Nama Lengkap *</label>
                                        <input
                                            type="text"
                                            placeholder="Nama lengkap pengawas"
                                            value={supervisorForm.data.name}
                                            onChange={(e) => supervisorForm.setData('name', e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm focus:border-primary focus:outline-none"
                                            required
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Jabatan *</label>
                                            <input
                                                type="text"
                                                placeholder="mis. TL Teknik / TC Lola"
                                                value={supervisorForm.data.role}
                                                onChange={(e) => supervisorForm.setData('role', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm focus:border-primary focus:outline-none"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Kategori Pengawas *</label>
                                            <select
                                                value={supervisorForm.data.category}
                                                onChange={(e) => supervisorForm.setData('category', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm focus:border-primary focus:outline-none"
                                            >
                                                <option value="Pengawas 1">Pengawas 1 (UP3)</option>
                                                <option value="Pengawas 2">Pengawas 2 (ULP)</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Unit Kerja *</label>
                                        <input
                                            type="text"
                                            placeholder="UP3 Banten Selatan / ULP..."
                                            value={supervisorForm.data.unit}
                                            onChange={(e) => supervisorForm.setData('unit', e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm focus:border-primary focus:outline-none"
                                            required
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">NIP (Opsional)</label>
                                            <input
                                                type="text"
                                                placeholder="NIP pegawai PLN"
                                                value={supervisorForm.data.nip}
                                                onChange={(e) => supervisorForm.setData('nip', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono focus:border-primary focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">No. Telepon</label>
                                            <input
                                                type="text"
                                                placeholder="0812-xxxx-xxxx"
                                                value={supervisorForm.data.phone}
                                                onChange={(e) => supervisorForm.setData('phone', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono focus:border-primary focus:outline-none"
                                            />
                                        </div>
                                    </div>
                                    {editingSupervisorId && (
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Status</label>
                                            <select
                                                value={supervisorForm.data.status}
                                                onChange={(e) => supervisorForm.setData('status', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm focus:border-primary focus:outline-none"
                                            >
                                                <option value="AKTIF">AKTIF</option>
                                                <option value="NONAKTIF">NONAKTIF</option>
                                            </select>
                                        </div>
                                    )}
                                    <button
                                        type="submit"
                                        disabled={supervisorForm.processing}
                                        className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover transition-colors disabled:opacity-60 mt-1"
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>{editingSupervisorId ? 'Simpan Perubahan' : 'Simpan Pengawas'}</span>
                                    </button>
                                </form>
                        ) : (
                                <form onSubmit={handleCreateContract} className="flex flex-col gap-3">
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Nomor SPK *</label>
                                        <input
                                            type="text"
                                            placeholder="0021.PJ/DAN.02.03/UP3-BTS/2026"
                                            value={contractForm.data.spk_number}
                                            onChange={(e) => contractForm.setData('spk_number', e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono focus:border-primary focus:outline-none"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Judul Kontrak KHS *</label>
                                        <input
                                            type="text"
                                            placeholder="Kontrak KHS Jasa Konstruksi Paket 1"
                                            value={contractForm.data.title}
                                            onChange={(e) => contractForm.setData('title', e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm focus:border-primary focus:outline-none"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Vendor Pelaksana *</label>
                                        <select
                                            value={contractForm.data.vendor_id}
                                            onChange={(e) => contractForm.setData('vendor_id', e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm focus:border-primary focus:outline-none"
                                        >
                                            {master.vendors.map((v) => (
                                                <option key={v.id} value={v.id}>
                                                    {v.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Kategori Paket *</label>
                                            <select
                                                value={contractForm.data.jenis_pekerjaan}
                                                onChange={(e) => contractForm.setData('jenis_pekerjaan', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm focus:border-primary focus:outline-none"
                                            >
                                                <option value="Paket 1">Paket 1</option>
                                                <option value="Paket 2">Paket 2</option>
                                                <option value="Tiang">Tiang</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Tipe Pengadaan *</label>
                                            <select
                                                value={contractForm.data.tipe_pengadaan}
                                                onChange={(e) => contractForm.setData('tipe_pengadaan', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm focus:border-primary focus:outline-none"
                                            >
                                                <option value="JASA">JASA</option>
                                                <option value="MATERIAL">MATERIAL</option>
                                                <option value="JASA & MATERIAL">JASA &amp; MATERIAL</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Total Pagu Kontrak (Rp) *</label>
                                        <input
                                            type="number"
                                            placeholder="1500000000"
                                            value={contractForm.data.total_pagu}
                                            onChange={(e) => contractForm.setData('total_pagu', e.target.value)}
                                            className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm font-mono focus:border-primary focus:outline-none"
                                            required
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Berlaku Dari</label>
                                            <input
                                                type="text"
                                                placeholder="01 Jan 2026"
                                                value={contractForm.data.valid_from}
                                                onChange={(e) => contractForm.setData('valid_from', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm focus:border-primary focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Berlaku Sampai</label>
                                            <input
                                                type="text"
                                                placeholder="31 Des 2026"
                                                value={contractForm.data.valid_to}
                                                onChange={(e) => contractForm.setData('valid_to', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm focus:border-primary focus:outline-none"
                                            />
                                        </div>
                                    </div>
                                    <div className={`grid gap-3 ${editingContractId ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                        <div>
                                            <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Pengawas Default (UP3)</label>
                                            <select
                                                value={contractForm.data.supervisor_name}
                                                onChange={(e) => contractForm.setData('supervisor_name', e.target.value)}
                                                className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm focus:border-primary focus:outline-none"
                                            >
                                                <option value="">-- Tanpa Pengawas Default --</option>
                                                {master.supervisors.map((s) => (
                                                    <option key={s.id} value={s.name}>
                                                        {s.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        {editingContractId && (
                                            <div>
                                                <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">Status Kontrak</label>
                                                <select
                                                    value={contractForm.data.status}
                                                    onChange={(e) => contractForm.setData('status', e.target.value)}
                                                    className="w-full px-3 py-2 rounded-lg border border-outline-variant text-sm focus:border-primary focus:outline-none"
                                                >
                                                    <option value="AKTIF">AKTIF</option>
                                                    <option value="NONAKTIF">NONAKTIF</option>
                                                </select>
                                            </div>
                                        )}
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={contractForm.processing}
                                        className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover transition-colors disabled:opacity-60 mt-1"
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>{editingContractId ? 'Simpan Perubahan' : 'Simpan Kontrak KHS'}</span>
                                    </button>
                                </form>
                        )}
                        </div>
                    </div>
                </div>
                );
            })()}
        </AppLayout>
    );
}

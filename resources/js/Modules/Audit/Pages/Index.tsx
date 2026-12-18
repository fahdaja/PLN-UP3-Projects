import { useMemo, useState } from 'react';
import { PaginationBar, usePagination } from '@/Shared/Components/PaginationBar';
import { AppLayout } from '@/Shared/Layouts/AppLayout';

interface AuditRow {
    seq: number;
    time: string;
    user: string;
    role: string | null;
    module: string | null;
    request_id: string | null;
    activity: string;
    object: string;
    source: string;
}

export default function AuditIndex({ audits }: { audits: AuditRow[] }) {
    const [search, setSearch] = useState('');
    const [moduleFilter, setModuleFilter] = useState('ALL');

    const modules = useMemo(() => {
        const set = new Set<string>();
        audits.forEach((a) => {
            if (a.module) set.add(a.module);
        });
        return ['ALL', ...Array.from(set)];
    }, [audits]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return audits.filter((a) => {
            if (moduleFilter !== 'ALL' && a.module !== moduleFilter) return false;
            if (!q) return true;
            return (
                a.activity.toLowerCase().includes(q) ||
                a.user.toLowerCase().includes(q) ||
                a.object.toLowerCase().includes(q) ||
                (a.request_id ?? '').toLowerCase().includes(q)
            );
        });
    }, [audits, search, moduleFilter]);

    const pager = usePagination(filtered, 15);

    return (
        <AppLayout
            title="Audit Log Aktivitas"
            subtitle="Jejak aktivitas pengguna lintas modul lengkap dengan Request ID untuk traceability"
            moduleName="Audit"
            searchPlaceholder="Cari aktivitas, user, objek, Request ID..."
            searchValue={search}
            onSearchChange={setSearch}
        >
            <div className="bg-surface-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-1.5">
                    {modules.map((m) => (
                        <button
                            key={m}
                            type="button"
                            onClick={() => setModuleFilter(m)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                moduleFilter === m
                                    ? 'bg-primary text-on-primary'
                                    : 'bg-surface-low text-on-surface-variant hover:text-on-surface'
                            }`}
                        >
                            {m}
                        </button>
                    ))}
                </div>

                <div className="w-full overflow-x-auto border border-outline-variant rounded-lg">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-surface-low border-b border-outline-variant">
                                <th className="py-2.5 px-4 text-xs font-semibold text-on-surface-variant">Waktu</th>
                                <th className="py-2.5 px-4 text-xs font-semibold text-on-surface-variant">Pengguna</th>
                                <th className="py-2.5 px-4 text-xs font-semibold text-on-surface-variant">Modul / Objek</th>
                                <th className="py-2.5 px-4 text-xs font-semibold text-on-surface-variant">Aktivitas</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-variant text-xs">
                            {pager.paginatedItems.map((a) => (
                                <tr key={a.seq} className="hover:bg-surface-low/60">
                                    <td className="py-3 px-4 font-mono whitespace-nowrap text-on-surface-variant">{a.time}</td>
                                    <td className="py-3 px-4">
                                        <div className="font-semibold text-on-surface">{a.user}</div>
                                        <div className="text-on-surface-variant">{a.role ?? '-'}</div>
                                    </td>
                                    <td className="py-3 px-4 whitespace-nowrap">
                                        <span className="px-2 py-0.5 rounded bg-primary-container text-primary font-semibold mr-1.5">
                                            {a.module ?? a.source}
                                        </span>
                                        <span className="font-mono text-on-surface">{a.object}</span>
                                    </td>
                                    <td className="py-3 px-4 text-on-surface">
                                        <div>{a.activity}</div>
                                        {a.request_id && (
                                            <div className="font-mono text-[10px] text-outline mt-0.5">
                                                REQ: {a.request_id}
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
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
                    pageSizeOptions={[15, 30, 50, 100]}
                />
            </div>
        </AppLayout>
    );
}

import { Pencil, Trash2, X } from 'lucide-react';
import { StatusBadge } from '@/Shared/Components/StatusBadge';

export type MasterDetailPayload =
    | {
          kind: 'contract';
          item: {
              id: string;
              spk_number: string;
              title: string;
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
          };
      }
    | {
          kind: 'materialContract';
          item: {
              id: string;
              nota_dinas: string;
              judul_pengadaan: string | null;
              nomor_spk: string;
              nama_vendor: string;
              nilai_spk: number;
              valid_from: string;
              valid_to: string;
              status: string;
              items?: { id: string; deskripsi: string; satuan: string; volume: number; harga_satuan: number; total_harga: number }[];
          };
      }
    | {
          kind: 'khs';
          item: {
              id: string;
              paket: string;
              section: string;
              kode: string;
              desc: string;
              sat: string;
              harga_satuan: number;
              tahun_berlaku: string | null;
          };
      }
    | {
          kind: 'vendor';
          item: {
              id: string;
              name: string;
              director: string;
              address?: string | null;
              phone: string;
              email: string;
              jenis_pekerjaan: string[];
              valid_to: string;
              status: string;
          };
      }
    | {
          kind: 'supervisor';
          item: {
              id: string;
              name: string;
              role: string;
              category: string;
              unit: string;
              nip: string | null;
              phone: string | null;
              status: string;
          };
      }
    | {
          kind: 'ulp';
          item: {
              id: string;
              code: string | null;
              name: string;
              address: string | null;
              manager: string | null;
              status: string;
          };
      }
    | {
          kind: 'penyulang';
          item: {
              id: string;
              kode: string | null;
              name: string;
              gardu_induk: string | null;
              ulp: string | null;
              status: string;
          };
      }
    | {
          kind: 'standar';
          item: {
              network: string;
              tiang_label: string;
              konstruksi_label: string;
              conductor_label: string;
              tiang_list: string[];
              konstruksi_list: string[];
          };
      };

const fmtRp = (val: number): string =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(val);

interface MasterDetailModalProps {
    detail: MasterDetailPayload;
    onClose: () => void;
    onEdit: () => void;
    onDelete: () => void;
}

export function MasterDetailModal({ detail, onClose, onEdit, onDelete }: MasterDetailModalProps) {
    const header = (() => {
        switch (detail.kind) {
            case 'contract':
                return { tag: 'KONTRAK KHS', title: detail.item.spk_number, sub: detail.item.vendor_name };
            case 'materialContract':
                return { tag: 'KONTRAK MATERIAL', title: detail.item.nomor_spk, sub: detail.item.nama_vendor };
            case 'khs':
                return { tag: 'HARGA SATUAN KHS', title: detail.item.kode, sub: `${detail.item.paket} • ${detail.item.section}` };
            case 'vendor':
                return { tag: 'MITRA VENDOR', title: detail.item.name, sub: `Direktur / PIC: ${detail.item.director}` };
            case 'supervisor':
                return { tag: 'DATA PENGAWAS', title: detail.item.name, sub: `${detail.item.role} • ${detail.item.unit}` };
            case 'ulp':
                return { tag: 'UNIT LAYANAN PELANGGAN', title: detail.item.name, sub: detail.item.code ?? '-' };
            case 'penyulang':
                return { tag: 'PENYULANG 20KV', title: detail.item.name, sub: detail.item.kode ?? '-' };
            case 'standar':
                return { tag: 'STANDAR KONSTRUKSI', title: `Jaringan ${detail.item.network}`, sub: `${detail.item.tiang_list.length} tipe tiang • ${detail.item.konstruksi_list.length} kode konstruksi` };
        }
    })();

    return (
        <div className="fixed inset-0 z-40 bg-on-surface/50 overflow-y-auto p-3 sm:p-5 flex items-start justify-center">
            <div
                role="dialog"
                aria-modal="true"
                className="bg-surface-lowest border border-outline-variant rounded-2xl w-full max-w-2xl my-6 shadow-xl overflow-hidden"
            >
                <header className="bg-primary text-on-primary px-6 py-4 flex items-start justify-between gap-4">
                    <div>
                        <span className="font-mono text-[11px] uppercase tracking-wider text-on-primary/80">
                            {header.tag}
                        </span>
                        <h2 className="font-headline text-lg font-bold leading-snug mt-0.5">{header.title}</h2>
                        <p className="text-xs text-on-primary/80 mt-0.5">{header.sub}</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup detail"
                        className="p-1.5 rounded-lg text-on-primary/80 hover:text-on-primary hover:bg-on-primary/15"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </header>

                <div className="p-6 flex flex-col gap-5 text-xs">
                    {detail.kind === 'contract' && (() => {
                        const c = detail.item;
                        const usedPct = c.total_pagu > 0 ? Math.min(100, Math.round((c.used_pagu / c.total_pagu) * 100)) : 0;
                        const barTone = usedPct >= 80 ? 'bg-rose-500' : usedPct >= 60 ? 'bg-amber-500' : 'bg-emerald-500';
                        const textTone = usedPct >= 80 ? 'text-rose-700' : usedPct >= 60 ? 'text-amber-700' : 'text-emerald-700';

                        return (
                            <>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div className="p-3.5 rounded-xl bg-surface border border-outline-variant">
                                        <p className="text-[10px] font-bold uppercase text-outline">Total Pagu</p>
                                        <p className="font-mono text-sm font-bold text-on-surface mt-1">{fmtRp(c.total_pagu)}</p>
                                    </div>
                                    <div className="p-3.5 rounded-xl bg-surface border border-outline-variant">
                                        <p className="text-[10px] font-bold uppercase text-outline">Terpakai</p>
                                        <p className="font-mono text-sm font-bold text-on-surface mt-1">{fmtRp(c.used_pagu)}</p>
                                    </div>
                                    <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/25">
                                        <p className="text-[10px] font-bold uppercase text-primary">Sisa Pagu</p>
                                        <p className="font-mono text-sm font-bold text-primary mt-1">{fmtRp(c.sisa_pagu)}</p>
                                    </div>
                                </div>

                                <div className="p-3.5 rounded-xl bg-surface border border-outline-variant flex flex-col gap-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="font-semibold text-on-surface-variant">Serapan Pagu Kontrak</span>
                                        <span className={`font-mono font-bold ${textTone}`}>{usedPct}%</span>
                                    </div>
                                    <div className="w-full h-2 bg-surface-low rounded-full overflow-hidden">
                                        <div className={`h-full rounded-full ${barTone}`} style={{ width: `${usedPct}%` }} />
                                    </div>
                                </div>

                                <dl className="grid grid-cols-2 gap-3 bg-surface p-4 rounded-xl border border-outline-variant">
                                    <div className="col-span-2">
                                        <dt className="text-[10px] uppercase font-bold text-outline">Judul Kontrak</dt>
                                        <dd className="font-semibold text-on-surface mt-0.5">{c.title}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-[10px] uppercase font-bold text-outline">Paket &amp; Pengadaan</dt>
                                        <dd className="mt-1 flex flex-wrap gap-1.5">
                                            <StatusBadge label={c.jenis_pekerjaan} />
                                            <StatusBadge label={c.tipe_pengadaan} />
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-[10px] uppercase font-bold text-outline">Status</dt>
                                        <dd className="mt-1"><StatusBadge label={c.status} dot /></dd>
                                    </div>
                                    <div>
                                        <dt className="text-[10px] uppercase font-bold text-outline">Pengawas Default</dt>
                                        <dd className="font-semibold text-on-surface mt-0.5">{c.supervisor_name || '-'}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-[10px] uppercase font-bold text-outline">Masa Berlaku</dt>
                                        <dd className="font-mono text-on-surface mt-0.5">{c.valid_from} – {c.valid_to}</dd>
                                    </div>
                                </dl>
                            </>
                        );
                    })()}

                    {detail.kind === 'materialContract' && (
                        <>
                            <dl className="grid grid-cols-2 gap-3 bg-surface p-4 rounded-xl border border-outline-variant">
                                <div className="col-span-2">
                                    <dt className="text-[10px] uppercase font-bold text-outline">Judul Pengadaan</dt>
                                    <dd className="font-semibold text-on-surface mt-0.5">{detail.item.judul_pengadaan || '-'}</dd>
                                </div>
                                <div>
                                    <dt className="text-[10px] uppercase font-bold text-outline">Nota Dinas</dt>
                                    <dd className="font-mono text-on-surface mt-0.5">{detail.item.nota_dinas}</dd>
                                </div>
                                <div>
                                    <dt className="text-[10px] uppercase font-bold text-outline">Nilai SPK</dt>
                                    <dd className="font-mono font-bold text-primary mt-0.5">{fmtRp(detail.item.nilai_spk)}</dd>
                                </div>
                                <div>
                                    <dt className="text-[10px] uppercase font-bold text-outline">Masa Berlaku</dt>
                                    <dd className="font-mono text-on-surface mt-0.5">{detail.item.valid_from} – {detail.item.valid_to}</dd>
                                </div>
                                <div>
                                    <dt className="text-[10px] uppercase font-bold text-outline">Status</dt>
                                    <dd className="mt-1"><StatusBadge label={detail.item.status} dot /></dd>
                                </div>
                            </dl>
                            {detail.item.items && detail.item.items.length > 0 && (
                                <div className="overflow-x-auto border border-outline-variant rounded-lg">
                                    <table className="w-full text-left text-xs">
                                        <thead>
                                            <tr className="bg-surface-low border-b border-outline-variant">
                                                <th className="py-2 px-3">Material</th>
                                                <th className="py-2 px-3 text-right">Vol</th>
                                                <th className="py-2 px-3 text-right">Harga Satuan</th>
                                                <th className="py-2 px-3 text-right">Total</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-outline-variant">
                                            {detail.item.items.map((it) => (
                                                <tr key={it.id}>
                                                    <td className="py-2 px-3">{it.deskripsi} ({it.satuan})</td>
                                                    <td className="py-2 px-3 text-right font-mono">{it.volume}</td>
                                                    <td className="py-2 px-3 text-right font-mono">{fmtRp(it.harga_satuan)}</td>
                                                    <td className="py-2 px-3 text-right font-mono font-semibold">{fmtRp(it.total_harga)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </>
                    )}

                    {detail.kind === 'khs' && (
                        <dl className="grid grid-cols-2 gap-3 bg-surface p-4 rounded-xl border border-outline-variant">
                            <div className="col-span-2">
                                <dt className="text-[10px] uppercase font-bold text-outline">Uraian Pekerjaan</dt>
                                <dd className="font-semibold text-on-surface mt-0.5">{detail.item.desc}</dd>
                            </div>
                            <div>
                                <dt className="text-[10px] uppercase font-bold text-outline">Paket / Seksi</dt>
                                <dd className="mt-1 flex gap-1.5">
                                    <StatusBadge label={detail.item.paket} />
                                    <StatusBadge label={detail.item.section} />
                                </dd>
                            </div>
                            <div>
                                <dt className="text-[10px] uppercase font-bold text-outline">Satuan / Tahun</dt>
                                <dd className="font-mono text-on-surface mt-0.5">{detail.item.sat} • {detail.item.tahun_berlaku ?? '-'}</dd>
                            </div>
                            <div className="col-span-2 pt-2 border-t border-outline-variant">
                                <dt className="text-[10px] uppercase font-bold text-primary">Harga Satuan KHS</dt>
                                <dd className="font-mono text-lg font-bold text-primary mt-0.5">{fmtRp(detail.item.harga_satuan)}</dd>
                            </div>
                        </dl>
                    )}

                    {detail.kind === 'vendor' && (
                        <dl className="grid grid-cols-2 gap-3 bg-surface p-4 rounded-xl border border-outline-variant">
                            <div>
                                <dt className="text-[10px] uppercase font-bold text-outline">Telepon</dt>
                                <dd className="font-mono text-on-surface mt-0.5">{detail.item.phone}</dd>
                            </div>
                            <div>
                                <dt className="text-[10px] uppercase font-bold text-outline">Email</dt>
                                <dd className="text-on-surface mt-0.5">{detail.item.email}</dd>
                            </div>
                            <div className="col-span-2">
                                <dt className="text-[10px] uppercase font-bold text-outline">Alamat Kantor</dt>
                                <dd className="text-on-surface mt-0.5">{detail.item.address || '-'}</dd>
                            </div>
                            <div>
                                <dt className="text-[10px] uppercase font-bold text-outline">Berlaku s/d</dt>
                                <dd className="font-mono text-on-surface mt-0.5">{detail.item.valid_to}</dd>
                            </div>
                            <div>
                                <dt className="text-[10px] uppercase font-bold text-outline">Status</dt>
                                <dd className="mt-1"><StatusBadge label={detail.item.status} dot /></dd>
                            </div>
                            <div className="col-span-2">
                                <dt className="text-[10px] uppercase font-bold text-outline">Paket KHS</dt>
                                <dd className="mt-1 flex flex-wrap gap-1.5">
                                    {(detail.item.jenis_pekerjaan ?? []).map((jp) => (
                                        <StatusBadge key={jp} label={jp} />
                                    ))}
                                </dd>
                            </div>
                        </dl>
                    )}

                    {detail.kind === 'supervisor' && (
                        <dl className="grid grid-cols-2 gap-3 bg-surface p-4 rounded-xl border border-outline-variant">
                            <div>
                                <dt className="text-[10px] uppercase font-bold text-outline">NIP</dt>
                                <dd className="font-mono text-on-surface mt-0.5">{detail.item.nip ?? '-'}</dd>
                            </div>
                            <div>
                                <dt className="text-[10px] uppercase font-bold text-outline">No. Telepon</dt>
                                <dd className="font-mono text-on-surface mt-0.5">{detail.item.phone ?? '-'}</dd>
                            </div>
                            <div>
                                <dt className="text-[10px] uppercase font-bold text-outline">Kategori</dt>
                                <dd className="mt-1"><StatusBadge label={detail.item.category} /></dd>
                            </div>
                            <div>
                                <dt className="text-[10px] uppercase font-bold text-outline">Status</dt>
                                <dd className="mt-1"><StatusBadge label={detail.item.status} dot /></dd>
                            </div>
                        </dl>
                    )}

                    {detail.kind === 'ulp' && (
                        <dl className="grid grid-cols-2 gap-3 bg-surface p-4 rounded-xl border border-outline-variant">
                            <div>
                                <dt className="text-[10px] uppercase font-bold text-outline">Kode ULP</dt>
                                <dd className="font-mono text-primary font-semibold mt-0.5">{detail.item.code ?? '-'}</dd>
                            </div>
                            <div>
                                <dt className="text-[10px] uppercase font-bold text-outline">Status</dt>
                                <dd className="mt-1"><StatusBadge label={detail.item.status} dot /></dd>
                            </div>
                            <div className="col-span-2">
                                <dt className="text-[10px] uppercase font-bold text-outline">Alamat</dt>
                                <dd className="text-on-surface mt-0.5">{detail.item.address ?? '-'}</dd>
                            </div>
                        </dl>
                    )}

                    {detail.kind === 'penyulang' && (
                        <dl className="grid grid-cols-2 gap-3 bg-surface p-4 rounded-xl border border-outline-variant">
                            <div>
                                <dt className="text-[10px] uppercase font-bold text-outline">Gardu Induk</dt>
                                <dd className="font-semibold text-on-surface mt-0.5">{detail.item.gardu_induk ?? '-'}</dd>
                            </div>
                            <div>
                                <dt className="text-[10px] uppercase font-bold text-outline">ULP Pengelola</dt>
                                <dd className="font-semibold text-on-surface mt-0.5">{detail.item.ulp ?? '-'}</dd>
                            </div>
                        </dl>
                    )}

                    {detail.kind === 'standar' && (
                        <div className="flex flex-col gap-3 bg-surface p-4 rounded-xl border border-outline-variant">
                            <p className="text-on-surface-variant">
                                {detail.item.tiang_label} · {detail.item.konstruksi_label} · {detail.item.conductor_label}
                            </p>
                            <div>
                                <p className="text-[10px] uppercase font-bold text-outline mb-1.5">Daftar Tipe Tiang</p>
                                <div className="flex flex-wrap gap-1.5">
                                    {detail.item.tiang_list.map((t) => (
                                        <span key={t} className="px-2.5 py-1 rounded-md bg-primary text-on-primary font-mono text-xs">
                                            {t}
                                        </span>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <p className="text-[10px] uppercase font-bold text-outline mb-1.5">Daftar Kode Konstruksi</p>
                                <div className="flex flex-wrap gap-1.5">
                                    {detail.item.konstruksi_list.map((k) => (
                                        <span key={k} className="px-2 py-1 rounded-md bg-surface-lowest border border-outline-variant font-mono text-xs">
                                            {k}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-outline-variant">
                        <button
                            type="button"
                            onClick={onDelete}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 font-semibold hover:bg-rose-100"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            Hapus Data
                        </button>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2 rounded-lg border border-outline-variant font-semibold text-on-surface-variant hover:bg-surface"
                            >
                                Tutup
                            </button>
                            <button
                                type="button"
                                onClick={onEdit}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary font-semibold hover:bg-primary-hover"
                            >
                                <Pencil className="w-3.5 h-3.5" />
                                Edit Data
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

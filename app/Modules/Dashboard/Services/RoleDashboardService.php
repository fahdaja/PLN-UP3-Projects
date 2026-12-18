<?php

declare(strict_types=1);

namespace App\Modules\Dashboard\Services;

use App\Modules\Auth\Models\User;
use App\Support\Enums\Role;
use Illuminate\Support\Facades\DB;

final class RoleDashboardService
{
    /**
     * @return array<string, mixed>
     */
    public function buildForUser(User $user): array
    {
        return match ($user->roleEnum()) {
            Role::ADMIN_SURVEY => $this->forAdminSurvey(),
            Role::ADMIN_DAFTUNG => $this->forAdminDaftung(),
            Role::ADMIN_WO => $this->forAdminWo(),
            Role::APPROVAL => $this->forApproval(),
            Role::PENGAWAS => $this->forPengawas(),
            Role::VENDOR => $this->forVendor($user),
            Role::ADMIN_GUDANG => $this->forAdminGudang(),
            Role::SUPER_ADMIN => $this->forSuperAdmin(),
        };
    }

    /**
     * @return array<string, mixed>
     */
    private function forAdminSurvey(): array
    {
        $total = DB::table('surveys')->count();
        $drafts = DB::table('surveys')->where('status', 'Draft')->count();
        $revisi = DB::table('surveys')->where('status', 'Revisi')->count();
        $submitted = DB::table('surveys')->whereIn('status', ['Menunggu AP2T', 'Terverifikasi'])->count();

        $queue = DB::table('surveys')
            ->whereIn('status', ['Draft', 'Revisi'])
            ->orderByDesc('updated_at')
            ->limit(8)
            ->get()
            ->map(static fn (object $s): array => [
                'id' => (string) $s->id,
                'title' => (string) $s->customer_name,
                'subtitle' => ((string) ($s->ulp ?? '-')).' • '.((string) ($s->daya_baru ?? $s->daya ?? '-')),
                'meta' => $s->revisi_reason ? "Revisi: {$s->revisi_reason}" : (string) $s->job_type,
                'badge' => (string) $s->status,
                'href' => '/survey',
            ])
            ->values()
            ->all();

        return [
            'role' => Role::ADMIN_SURVEY->value,
            'title' => 'Dashboard Survey & Geotagging',
            'subtitle' => 'Pantau draf survey lapangan, berkas revisi dari AP2T, dan kelengkapan geotagging tiang',
            'primaryAction' => ['label' => 'Buka Survey Pelanggan', 'href' => '/survey'],
            'showStockWidgets' => false,
            'showActiveWoWidget' => false,
            'showSystemHealthWidget' => false,
            'kpis' => [
                ['label' => 'Total Berkas Survey', 'value' => $total, 'hint' => 'Seluruh survey tercatat', 'tone' => 'sky', 'href' => '/survey'],
                ['label' => 'Draf Belum Diajukan', 'value' => $drafts, 'hint' => 'Siap dilengkapi & diajukan ke AP2T', 'tone' => 'amber', 'href' => '/survey'],
                ['label' => 'Perlu Revisi AP2T', 'value' => $revisi, 'hint' => 'Dikembalikan untuk perbaikan data', 'tone' => 'rose', 'href' => '/survey'],
                ['label' => 'Sudah Diajukan / Verified', 'value' => $submitted, 'hint' => 'Masuk antrean AP2T atau Daftung', 'tone' => 'emerald', 'href' => '/survey'],
            ],
            'actionQueue' => [
                'title' => 'Berkas Survey Perlu Tindak Lanjut (Draft & Revisi)',
                'emptyMessage' => 'Semua berkas survey sudah diajukan ke antrean AP2T.',
                'ctaLabel' => 'Kelola Survey',
                'ctaHref' => '/survey',
                'items' => $queue,
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function forAdminDaftung(): array
    {
        $menungguAp2t = DB::table('surveys')->where('status', 'Menunggu AP2T')->count();
        $totalDaftung = DB::table('daftungs')->count();
        $belumWo = DB::table('daftungs')->where('wo_issued', 'Belum')->count();
        $belumNidiSlo = DB::table('daftungs')->where(static function ($q): void {
            $q->where('nidi', false)->orWhere('slo', false);
        })->count();

        $queue = DB::table('surveys')
            ->where('status', 'Menunggu AP2T')
            ->orderByDesc('updated_at')
            ->limit(8)
            ->get()
            ->map(static fn (object $s): array => [
                'id' => (string) $s->id,
                'title' => (string) $s->customer_name,
                'subtitle' => ((string) ($s->ulp ?? '-')).' • '.((string) ($s->daya_baru ?? $s->daya ?? '-')),
                'meta' => 'IDPEL: '.((string) ($s->idpel ?: 'Belum diisi')),
                'badge' => (string) ($s->payment_status ?? 'Menunggu AP2T'),
                'href' => '/pradaftung',
            ])
            ->values()
            ->all();

        return [
            'role' => Role::ADMIN_DAFTUNG->value,
            'title' => 'Dashboard AP2T & Daftar Tunggu',
            'subtitle' => 'Verifikasi pembayaran AP2T, kesiapan NIDI/SLO, dan antrean pelanggan siap terbit WO',
            'primaryAction' => ['label' => 'Verifikasi AP2T', 'href' => '/pradaftung'],
            'showStockWidgets' => false,
            'showActiveWoWidget' => false,
            'showSystemHealthWidget' => false,
            'kpis' => [
                ['label' => 'Antrean Verifikasi AP2T', 'value' => $menungguAp2t, 'hint' => 'Survey menunggu cek bayar AP2T', 'tone' => 'amber', 'href' => '/pradaftung'],
                ['label' => 'Total Daftar Tunggu', 'value' => $totalDaftung, 'hint' => 'Pelanggan terverifikasi lunas', 'tone' => 'emerald', 'href' => '/daftung'],
                ['label' => 'Siap Terbit WO', 'value' => $belumWo, 'hint' => 'Sudah Daftung, belum ada WO', 'tone' => 'violet', 'href' => '/daftung'],
                ['label' => 'NIDI / SLO Belum Lengkap', 'value' => $belumNidiSlo, 'hint' => 'Perlu konfirmasi sertifikat', 'tone' => 'rose', 'href' => '/daftung'],
            ],
            'actionQueue' => [
                'title' => 'Antrean Survey Menunggu Verifikasi AP2T',
                'emptyMessage' => 'Tidak ada survey yang menunggu verifikasi AP2T saat ini.',
                'ctaLabel' => 'Buka Potensi Daftung',
                'ctaHref' => '/pradaftung',
                'items' => $queue,
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function forAdminWo(): array
    {
        $siapWo = DB::table('daftungs')->where('wo_issued', 'Belum')->count();
        $pending = DB::table('work_orders')->where('approval_status', 'PENDING')->count();
        $rejected = DB::table('work_orders')->where('approval_status', 'REJECTED')->count();
        $approved = DB::table('work_orders')->where('approval_status', 'APPROVED')->count();

        $queue = DB::table('work_orders')
            ->whereIn('approval_status', ['REJECTED', 'PENDING'])
            ->orderByRaw("CASE WHEN approval_status = 'REJECTED' THEN 0 ELSE 1 END")
            ->orderByDesc('updated_at')
            ->limit(8)
            ->get()
            ->map(static fn (object $wo): array => [
                'id' => (string) $wo->no_work_order,
                'title' => (string) $wo->customer_name,
                'subtitle' => ((string) $wo->category).' • '.((string) $wo->vendor),
                'meta' => $wo->rejection_reason ? "Revisi Asman: {$wo->rejection_reason}" : 'Menunggu persetujuan Asman',
                'badge' => (string) $wo->approval_status,
                'href' => '/wo',
            ])
            ->values()
            ->all();

        return [
            'role' => Role::ADMIN_WO->value,
            'title' => 'Dashboard Penerbitan Work Order',
            'subtitle' => 'Terbitkan WO Paket 1/2/Tiang, pantau revisi Asman Konstruksi, dan kelola pagu kontrak KHS',
            'primaryAction' => ['label' => 'Terbitkan Work Order', 'href' => '/wo'],
            'showStockWidgets' => false,
            'showActiveWoWidget' => false,
            'showSystemHealthWidget' => false,
            'kpis' => [
                ['label' => 'Daftung Siap Terbit WO', 'value' => $siapWo, 'hint' => 'Pelanggan lunas menunggu WO', 'tone' => 'violet', 'href' => '/wo'],
                ['label' => 'Menunggu Persetujuan Asman', 'value' => $pending, 'hint' => 'Sedang direview Asman Konstruksi', 'tone' => 'amber', 'href' => '/persetujuan-wo'],
                ['label' => 'WO Dikembalikan (Revisi)', 'value' => $rejected, 'hint' => 'Perlu perbaikan & ajukan ulang', 'tone' => 'rose', 'href' => '/wo'],
                ['label' => 'WO Aktif / Disetujui', 'value' => $approved, 'hint' => 'Berjalan di tahap konstruksi', 'tone' => 'emerald', 'href' => '/wo'],
            ],
            'actionQueue' => [
                'title' => 'Work Order Perlu Revisi & Menunggu Persetujuan',
                'emptyMessage' => 'Seluruh Work Order sudah disetujui Asman Konstruksi.',
                'ctaLabel' => 'Kelola Work Order',
                'ctaHref' => '/wo',
                'items' => $queue,
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function forApproval(): array
    {
        $pending = DB::table('work_orders')->where('approval_status', 'PENDING')->count();
        $approved = DB::table('work_orders')->where('approval_status', 'APPROVED')->count();
        $rejected = DB::table('work_orders')->where('approval_status', 'REJECTED')->count();
        $inConstruction = DB::table('work_orders')->where('status', 'Konstruksi')->count();

        $queue = DB::table('work_orders')
            ->where('approval_status', 'PENDING')
            ->orderByDesc('created_at')
            ->limit(8)
            ->get()
            ->map(static fn (object $wo): array => [
                'id' => (string) $wo->no_work_order,
                'title' => (string) $wo->customer_name,
                'subtitle' => ((string) $wo->category).' • '.((string) $wo->vendor),
                'meta' => 'SPK: '.((string) ($wo->spk_number ?? '-')),
                'badge' => 'PENDING',
                'href' => '/persetujuan-wo',
            ])
            ->values()
            ->all();

        return [
            'role' => Role::APPROVAL->value,
            'title' => 'Dashboard Persetujuan Asman Konstruksi',
            'subtitle' => 'Review RAB & otorisasi tanda tangan digital Work Order konstruksi',
            'primaryAction' => ['label' => 'Buka Antrean Persetujuan', 'href' => '/persetujuan-wo'],
            'showStockWidgets' => false,
            'showActiveWoWidget' => true,
            'showSystemHealthWidget' => false,
            'kpis' => [
                ['label' => 'WO Menunggu TTD Asman', 'value' => $pending, 'hint' => 'Perlu review RAB & approval digital', 'tone' => 'amber', 'href' => '/persetujuan-wo'],
                ['label' => 'WO Telah Disetujui', 'value' => $approved, 'hint' => 'WO resmi terbit & siap konstruksi', 'tone' => 'emerald', 'href' => '/persetujuan-wo'],
                ['label' => 'WO Dikembalikan / Revisi', 'value' => $rejected, 'hint' => 'Dikembalikan ke Admin WO', 'tone' => 'rose', 'href' => '/persetujuan-wo'],
                ['label' => 'WO Dalam Konstruksi', 'value' => $inConstruction, 'hint' => 'Sedang dikerjakan mitra di lapangan', 'tone' => 'cyan', 'href' => '/wo'],
            ],
            'actionQueue' => [
                'title' => 'Work Order Menunggu Tanda Tangan Asman',
                'emptyMessage' => 'Tidak ada Work Order PENDING. Semua antrean sudah diproses.',
                'ctaLabel' => 'Review & Setujui WO',
                'ctaHref' => '/persetujuan-wo',
                'items' => $queue,
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function forPengawas(): array
    {
        $sjPending = DB::table('vendor_pickup_transactions')
            ->where(static function ($q): void {
                $q->whereNull('status')->orWhere('status', 'MENUNGGU_VERIFIKASI');
            })
            ->count();
        $returPending = DB::table('work_orders')->where('retur_status', 'MENUNGGU_PENGAWAS')->count();
        $closeoutOpen = DB::table('work_orders')
            ->where('approval_status', 'APPROVED')
            ->where(static function ($q): void {
                $q->whereNull('progress_jasa_locked')->orWhere('progress_jasa_locked', false);
            })
            ->count();
        $sweepingDraft = DB::table('sweepings')->where('status', 'DRAFT')->count();

        $queue = DB::table('vendor_pickup_transactions')
            ->where(static function ($q): void {
                $q->whereNull('status')->orWhere('status', 'MENUNGGU_VERIFIKASI');
            })
            ->orderByDesc('created_at')
            ->limit(8)
            ->get()
            ->map(static fn (object $p): array => [
                'id' => (string) $p->surat_jalan_number,
                'title' => (string) $p->customer_name,
                'subtitle' => ((string) $p->no_work_order).' • '.((string) $p->vendor_name),
                'meta' => 'Tgl SJ: '.((string) $p->date),
                'badge' => 'MENUNGGU_VERIFIKASI',
                'href' => '/verifikasi-pengawas',
            ])
            ->values()
            ->all();

        return [
            'role' => Role::PENGAWAS->value,
            'title' => 'Dashboard Pengawas Lapangan',
            'subtitle' => 'Verifikasi fisik Surat Jalan TUG-9, penguncian Closeout Jasa, TUG-10, dan TTD Sweeping',
            'primaryAction' => ['label' => 'Buka Verifikasi Pengawas', 'href' => '/verifikasi-pengawas'],
            'showStockWidgets' => false,
            'showActiveWoWidget' => false,
            'showSystemHealthWidget' => false,
            'kpis' => [
                ['label' => 'SJ TUG-9 Menunggu Cek', 'value' => $sjPending, 'hint' => 'Surat Jalan vendor belum diverifikasi', 'tone' => 'amber', 'href' => '/verifikasi-pengawas'],
                ['label' => 'Retur TUG-10 Menunggu', 'value' => $returPending, 'hint' => 'Perlu pengesahan ke Gudang', 'tone' => 'violet', 'href' => '/verifikasi-pengawas'],
                ['label' => 'WO Belum Closeout', 'value' => $closeoutOpen, 'hint' => 'Konstruksi fisik masih berjalan', 'tone' => 'cyan', 'href' => '/verifikasi-pengawas'],
                ['label' => 'Sweeping Draft (TTD)', 'value' => $sweepingDraft, 'hint' => 'Menunggu verifikasi Pengawas', 'tone' => 'indigo', 'href' => '/sweeping-material'],
            ],
            'actionQueue' => [
                'title' => 'Surat Jalan (TUG-9) Menunggu Verifikasi Fisik',
                'emptyMessage' => 'Seluruh Surat Jalan TUG-9 saat ini sudah diverifikasi.',
                'ctaLabel' => 'Mulai Verifikasi',
                'ctaHref' => '/verifikasi-pengawas',
                'items' => $queue,
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function forVendor(User $user): array
    {
        $vendorLower = strtolower(trim((string) $user->vendor_name));
        $baseQuery = DB::table('work_orders')
            ->where('approval_status', 'APPROVED')
            ->whereRaw('LOWER(vendor) = ?', [$vendorLower]);

        $totalWo = (clone $baseQuery)->count();
        $siapAmbil = (clone $baseQuery)->where('reservation_status', '!=', 'Belum Reservasi')->whereNull('surat_jalan_number')->count();
        $returDitolak = (clone $baseQuery)->where('retur_status', 'RETUR_DITOLAK')->count();
        $closeoutDone = (clone $baseQuery)->where('progress_jasa_locked', true)->count();

        $queue = (clone $baseQuery)
            ->orderByDesc('updated_at')
            ->limit(8)
            ->get()
            ->map(static fn (object $wo): array => [
                'id' => (string) $wo->no_work_order,
                'title' => (string) $wo->customer_name,
                'subtitle' => ((string) $wo->category).' • Progres '.((int) $wo->progress).'%',
                'meta' => $wo->retur_status === 'RETUR_DITOLAK'
                    ? "Retur Ditolak: {$wo->retur_rejection_reason}"
                    : 'Reservasi: '.((string) ($wo->reservation_status ?? '-')),
                'badge' => $wo->retur_status === 'RETUR_DITOLAK' ? 'RETUR_DITOLAK' : (string) $wo->status,
                'href' => '/vendor-ambil',
            ])
            ->values()
            ->all();

        return [
            'role' => Role::VENDOR->value,
            'title' => 'Portal Eksekusi Vendor — '.((string) ($user->vendor_name ?: $user->name)),
            'subtitle' => 'Pantau WO khusus mitra Anda: pengambilan material TUG-9, progres jasa, dan retur TUG-10',
            'primaryAction' => ['label' => 'Buka Pengambilan & Retur', 'href' => '/vendor-ambil'],
            'showStockWidgets' => false,
            'showActiveWoWidget' => false,
            'showSystemHealthWidget' => false,
            'kpis' => [
                ['label' => 'WO Aktif Milik Anda', 'value' => $totalWo, 'hint' => 'Disetujui Asman untuk dikerjakan', 'tone' => 'sky', 'href' => '/vendor-ambil'],
                ['label' => 'Siap Ambil Material', 'value' => $siapAmbil, 'hint' => 'Sudah reservasi, belum TUG-9', 'tone' => 'amber', 'href' => '/vendor-ambil'],
                ['label' => 'Progres Closeout Selesai', 'value' => $closeoutDone, 'hint' => 'Sudah dikunci Pengawas', 'tone' => 'emerald', 'href' => '/vendor-ambil'],
                ['label' => 'Retur TUG-10 Ditolak', 'value' => $returDitolak, 'hint' => 'Perlu perbaikan & ajukan ulang', 'tone' => 'rose', 'href' => '/vendor-ambil'],
            ],
            'actionQueue' => [
                'title' => 'Daftar Work Order Aktif Mitra Anda',
                'emptyMessage' => 'Belum ada Work Order aktif yang ditugaskan ke vendor Anda.',
                'ctaLabel' => 'Kelola TUG-9 / Jasa / TUG-10',
                'ctaHref' => '/vendor-ambil',
                'items' => $queue,
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function forAdminGudang(): array
    {
        $belumReservasi = DB::table('work_orders')
            ->where('approval_status', 'APPROVED')
            ->where('reservation_status', 'Belum Reservasi')
            ->count();
        $belumGi = DB::table('vendor_pickup_transactions')->whereNull('gi_number')->count();
        $returGudang = DB::table('work_orders')->where('retur_status', 'MENUNGGU_GUDANG')->count();
        $sweepingGudang = DB::table('sweepings')->where('status', 'DIVERIFIKASI_PENGAWAS')->count();

        $queue = DB::table('vendor_pickup_transactions')
            ->whereNull('gi_number')
            ->orderByDesc('created_at')
            ->limit(8)
            ->get()
            ->map(static fn (object $p): array => [
                'id' => (string) $p->surat_jalan_number,
                'title' => (string) $p->customer_name,
                'subtitle' => ((string) $p->no_work_order).' • '.((string) $p->vendor_name),
                'meta' => 'Status Pengawas: '.((string) ($p->status ?? 'MENUNGGU')),
                'badge' => 'Belum GI',
                'href' => '/mutasi-material',
            ])
            ->values()
            ->all();

        return [
            'role' => Role::ADMIN_GUDANG->value,
            'title' => 'Dashboard Logistik & Gudang Material',
            'subtitle' => 'Kelola reservasi SAP/Non-SAP, input GI TUG-9, penerimaan retur TUG-10, dan stok kritis',
            'primaryAction' => ['label' => 'Buka Mutasi Gudang', 'href' => '/mutasi-material'],
            'showStockWidgets' => true,
            'showActiveWoWidget' => false,
            'showSystemHealthWidget' => false,
            'kpis' => [
                ['label' => 'WO Belum Reservasi', 'value' => $belumReservasi, 'hint' => 'Menunggu alokasi stok gudang', 'tone' => 'amber', 'href' => '/reservasi-material'],
                ['label' => 'SJ Belum Input GI SAP', 'value' => $belumGi, 'hint' => 'Barang keluar TUG-9 belum GI', 'tone' => 'rose', 'href' => '/mutasi-material'],
                ['label' => 'Retur TUG-10 Masuk', 'value' => $returGudang, 'hint' => 'Menunggu cek fisik & terima rak', 'tone' => 'violet', 'href' => '/mutasi-material'],
                ['label' => 'Sweeping Menunggu Lock', 'value' => $sweepingGudang, 'hint' => 'Siap pengesahan final Gudang', 'tone' => 'indigo', 'href' => '/sweeping-material'],
            ],
            'actionQueue' => [
                'title' => 'Surat Jalan (TUG-9) Menunggu Input Nomor GI SAP',
                'emptyMessage' => 'Seluruh transaksi TUG-9 sudah memiliki Nomor GI SAP.',
                'ctaLabel' => 'Input GI di Mutasi Gudang',
                'ctaHref' => '/mutasi-material',
                'items' => $queue,
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function forSuperAdmin(): array
    {
        $pendingWo = DB::table('work_orders')->where('approval_status', 'PENDING')->count();
        $belumReservasi = DB::table('work_orders')
            ->where('approval_status', 'APPROVED')
            ->where('reservation_status', 'Belum Reservasi')
            ->count();
        $belumGi = DB::table('vendor_pickup_transactions')->whereNull('gi_number')->count();
        $sweepingAktif = DB::table('sweepings')->whereIn('status', ['DRAFT', 'DIVERIFIKASI_PENGAWAS'])->count();

        $queue = DB::table('work_orders')
            ->where('approval_status', 'PENDING')
            ->orderByDesc('created_at')
            ->limit(6)
            ->get()
            ->map(static fn (object $wo): array => [
                'id' => (string) $wo->no_work_order,
                'title' => (string) $wo->customer_name,
                'subtitle' => ((string) $wo->category).' • '.((string) $wo->vendor),
                'meta' => 'Menunggu Persetujuan Asman',
                'badge' => 'PENDING',
                'href' => '/persetujuan-wo',
            ])
            ->values()
            ->all();

        return [
            'role' => Role::SUPER_ADMIN->value,
            'title' => 'Dashboard Eksekutif PROMOTOR',
            'subtitle' => 'Kontrol menyeluruh lintas divisi: Perencanaan, AP2T, Work Order, Logistik Gudang, & Sweeping',
            'primaryAction' => ['label' => 'Kelola Master Data', 'href' => '/master-data'],
            'showStockWidgets' => true,
            'showActiveWoWidget' => true,
            'showSystemHealthWidget' => true,
            'kpis' => [
                ['label' => 'WO Menunggu Asman', 'value' => $pendingWo, 'hint' => 'Antrean persetujuan konstruksi', 'tone' => 'amber', 'href' => '/persetujuan-wo'],
                ['label' => 'WO Belum Reservasi', 'value' => $belumReservasi, 'hint' => 'Menunggu alokasi stok gudang', 'tone' => 'violet', 'href' => '/reservasi-material'],
                ['label' => 'SJ Belum GI SAP', 'value' => $belumGi, 'hint' => 'Mutasi keluar TUG-9 terbuka', 'tone' => 'rose', 'href' => '/mutasi-material'],
                ['label' => 'Sweeping Dalam Proses', 'value' => $sweepingAktif, 'hint' => 'Draft & diverifikasi Pengawas', 'tone' => 'indigo', 'href' => '/sweeping-material'],
            ],
            'actionQueue' => [
                'title' => 'Sorotan Antrean Lintas Modul',
                'emptyMessage' => 'Tidak ada antrean kritis yang tertunda saat ini.',
                'ctaLabel' => 'Buka Persetujuan WO',
                'ctaHref' => '/persetujuan-wo',
                'items' => $queue,
            ],
        ];
    }
}

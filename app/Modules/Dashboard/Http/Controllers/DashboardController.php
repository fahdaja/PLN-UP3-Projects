<?php

declare(strict_types=1);

namespace App\Modules\Dashboard\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Auth\DTO\AuthenticatedUserDto;
use App\Modules\Auth\Models\User;
use App\Modules\Dashboard\Contracts\DashboardMetricsReader;
use App\Modules\Dashboard\Services\RoleDashboardService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

final class DashboardController extends Controller
{
    public function index(
        Request $request,
        DashboardMetricsReader $reader,
        RoleDashboardService $roleDashboard,
    ): Response {
        /** @var User $user */
        $user = $request->user();
        $summary = $reader->summarizeForUser(AuthenticatedUserDto::fromModel($user));

        return Inertia::render('Modules/Dashboard/Pages/Index', [
            'summary' => $summary->toArray(),
            'roleWorkspace' => $roleDashboard->buildForUser($user),
        ]);
    }

    public function modulePlaceholder(Request $request): Response
    {
        $slug = (string) $request->route('slug', '');
        $catalog = [
            'survey' => ['title' => 'Survey Pelanggan & Geotag', 'phase' => 'Fase 2', 'module' => 'Survey (SRV)', 'desc' => 'Form bertahap pelanggan, peta tiang Leaflet, kalkulasi RAB otomatis KHS, dan draf offline.'],
            'pradaftung' => ['title' => 'Potensi Daftung (AP2T)', 'phase' => 'Fase 2', 'module' => 'Daftung (DFT)', 'desc' => 'Verifikasi antrean survey siap masuk AP2T menjadi Daftar Tunggu resmi.'],
            'daftung' => ['title' => 'Daftar Tunggu (Daftung)', 'phase' => 'Fase 2', 'module' => 'Daftung (DFT)', 'desc' => 'Monitoring pelanggan terverifikasi AP2T, status bayar, NIDI/SLO, dan kesiapan terbit WO.'],
            'wo' => ['title' => 'Work Order (P1 / P2 / TB)', 'phase' => 'Fase 2', 'module' => 'WorkOrder (WO)', 'desc' => 'Penerbitan WO Paket 1, Paket 2, dan WO Tiang dengan penomoran atomik dan kontrak KHS aktif.'],
            'persetujuan-wo' => ['title' => 'Persetujuan WO (Asman)', 'phase' => 'Fase 2', 'module' => 'WorkOrder (WO)', 'desc' => 'Review RAB WO berstatus PENDING beserta tanda tangan digital Asman Konstruksi.'],
            'reservasi-material' => ['title' => 'Reservasi Material (SAP / Non-SAP)', 'phase' => 'Fase 3', 'module' => 'Reservation (RSV)', 'desc' => 'Reservasi stok gudang dengan row locking, Hold/Unhold, dan substitusi material.'],
            'vendor-ambil' => ['title' => 'Pengambilan & Retur Vendor', 'phase' => 'Fase 3', 'module' => 'Vendor (VND)', 'desc' => 'Surat Jalan TUG-9 bertahap, input progres jasa, realisasi terpasang, dan retur TUG-10.'],
            'verifikasi-pengawas' => ['title' => 'Verifikasi Pengawas & Closeout', 'phase' => 'Fase 3', 'module' => 'Supervision (SPV)', 'desc' => 'Verifikasi fisik Surat Jalan TUG-9, kunci Closeout jasa, dan pengesahan TUG-10.'],
            'stok-gudang' => ['title' => 'Stok Gudang Logistik', 'phase' => 'Fase 3', 'module' => 'Warehouse (WH)', 'desc' => 'Monitoring qtyFisik, qtySap, qtyMrwi, qtyAlokasi, qtySisa, dan normalisasi kode material.'],
            'mutasi-material' => ['title' => 'Mutasi Gudang (GI TUG-9 & TUG-10)', 'phase' => 'Fase 3', 'module' => 'Warehouse (WH)', 'desc' => 'Input Nomor GI SAP anti-duplikasi, verifikasi retur parsial, dan penguncian GI final.'],
            'sweeping-material' => ['title' => 'Sweeping Material (4 TTD)', 'phase' => 'Fase 3', 'module' => 'Sweeping (SWP)', 'desc' => 'Checklist kelayakan Multi-WO, 4 Tanda Tangan Digital, cetak format PLN, dan ekspor Excel.'],
            'audit' => ['title' => 'Audit Log Aktivitas', 'phase' => 'Fase 2', 'module' => 'Audit (AUD)', 'desc' => 'Jejak aktivitas pengguna lintas modul lengkap dengan Request ID dan entitas terdampak.'],
            'pengaturan' => ['title' => 'Pengaturan & User', 'phase' => 'Fase 2', 'module' => 'Auth & MasterData', 'desc' => 'Manajemen akun RBAC, status PostgreSQL, serta reset seed (khusus lokal/Super Admin).'],
        ];

        $meta = $catalog[$slug] ?? [
            'title' => ucfirst($slug),
            'phase' => 'Fase Berikutnya',
            'module' => 'Core',
            'desc' => 'Modul ini terjadwal pada fase implementasi berikutnya sesuai PRD v1.2.',
        ];

        return Inertia::render('Modules/Dashboard/Pages/ModuleRoadmap', [
            'slug' => $slug,
            'meta' => $meta,
        ]);
    }
}

<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Auth\Models\User;
use App\Modules\Sweeping\Models\Sweeping;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class SlicedModulesParityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_work_order_reassign_supervisor_persists_history(): void
    {
        $admin = User::query()->where('username', 'superadmin')->firstOrFail();
        $wo = DB::table('work_orders')->first();
        $this->assertNotNull($wo);

        $this->actingAs($admin)->get('/wo')->assertOk();
        $this->actingAs($admin)->get('/persetujuan-wo')->assertOk();

        $this->actingAs($admin)
            ->post("/wo/{$wo->id}/reassign-supervisor", [
                'slot' => 'Pengawas 1',
                'new_supervisor' => 'Pengawas Baru Uji',
                'reason' => 'Rotasi penugasan lapangan ULP',
            ])
            ->assertSessionHas('success');

        $updated = DB::table('work_orders')->where('id', $wo->id)->first();
        $this->assertSame('Pengawas Baru Uji', $updated->supervisor);
        $this->assertSame('Pengawas Baru Uji', $updated->supervisor1);
        $history = json_decode((string) $updated->supervisor_history, true);
        $this->assertIsArray($history);
        $this->assertNotEmpty($history);
        $this->assertSame('Pengawas Baru Uji', $history[0]['to']);
    }

    public function test_reservation_hold_reason_and_material_substitution(): void
    {
        $admin = User::query()->where('username', 'superadmin')->firstOrFail();
        $wo = DB::table('work_orders')->where('approval_status', 'APPROVED')->first();
        $this->assertNotNull($wo);

        $this->actingAs($admin)->get('/reservasi-material')->assertOk();

        $this->actingAs($admin)
            ->post("/reservasi-material/{$wo->id}/hold", [
                'hold' => true,
                'reason' => 'Menunggu izin ROW jalan provinsi',
            ])
            ->assertSessionHas('success');

        $held = DB::table('work_orders')->where('id', $wo->id)->first();
        $this->assertTrue((bool) $held->is_hold);
        $this->assertSame('Menunggu izin ROW jalan provinsi', $held->hold_reason);

        $this->actingAs($admin)
            ->post("/reservasi-material/{$wo->id}/hold", [
                'hold' => false,
                'reason' => null,
            ])
            ->assertSessionHas('success');

        $mat = DB::table('wo_materials')->where('wo_id', $wo->id)->orderBy('idx')->first();
        if ($mat !== null) {
            $this->actingAs($admin)
                ->post("/reservasi-material/{$wo->id}/substitute", [
                    'idx' => $mat->idx,
                    'new_code' => 'MAT-SUB-999',
                    'new_material' => 'Kabel Pengganti Spesifikasi Setara',
                    'reason' => 'Stok utama kosong sementara',
                ])
                ->assertSessionHas('success');

            $updatedMat = DB::table('wo_materials')
                ->where('wo_id', $wo->id)
                ->where('idx', $mat->idx)
                ->first();
            $this->assertSame('MAT-SUB-999', $updatedMat->kode);
            $this->assertSame('Kabel Pengganti Spesifikasi Setara', $updatedMat->material);
        }
    }

    public function test_vendor_pickup_supervision_notes_and_warehouse_gi_flow(): void
    {
        $admin = User::query()->where('username', 'superadmin')->firstOrFail();
        $wo = DB::table('work_orders')->where('approval_status', 'APPROVED')->first();
        $this->assertNotNull($wo);
        $mat = DB::table('wo_materials')->where('wo_id', $wo->id)->orderBy('idx')->first();
        if ($mat === null) {
            DB::table('wo_materials')->insert([
                'wo_id' => $wo->id,
                'idx' => 0,
                'kode' => 'MAT-UJI-01',
                'material' => 'Kabel Uji Pengambilan TUG-9',
                'qty_reksis' => 10,
                'unit' => 'm',
            ]);
            $mat = DB::table('wo_materials')->where('wo_id', $wo->id)->orderBy('idx')->first();
        }
        $this->assertNotNull($mat);

        $this->actingAs($admin)->get('/vendor-ambil')->assertOk();
        $this->actingAs($admin)->get('/verifikasi-pengawas')->assertOk();
        $this->actingAs($admin)->get('/mutasi-material')->assertOk();

        $this->actingAs($admin)
            ->post("/vendor-ambil/{$wo->id}/pickup", [
                'surat_jalan_number' => 'SJ-TEST-2026-099',
                'notes' => 'Armada truk B 1234 PLN',
                'items' => [
                    ['idx' => $mat->idx, 'qty_take' => 1],
                ],
            ])
            ->assertSessionHas('success');

        $pickup = DB::table('vendor_pickup_transactions')
            ->where('surat_jalan_number', 'SJ-TEST-2026-099')
            ->first();
        $this->assertNotNull($pickup);

        $this->actingAs($admin)
            ->post("/verifikasi-pengawas/sj/{$pickup->id}/verify", [
                'status' => 'SESUAI',
                'notes' => 'Fisik lengkap dan tersegel',
            ])
            ->assertSessionHas('success');

        $this->actingAs($admin)
            ->post("/mutasi-material/gi/{$pickup->id}", [
                'gi_number' => '4900999888',
            ])
            ->assertSessionHas('success');

        $verified = DB::table('vendor_pickup_transactions')->where('id', $pickup->id)->first();
        $this->assertSame('SESUAI', $verified->status);
        $this->assertSame('4900999888', $verified->gi_number);
    }

    public function test_sweeping_four_digital_signatures_and_csv_export(): void
    {
        $admin = User::query()->where('username', 'superadmin')->firstOrFail();
        $wo = DB::table('work_orders')->where('approval_status', 'APPROVED')->first();
        $this->assertNotNull($wo);

        // Ensure WO has GI & closeout so sweeping creation succeeds cleanly
        DB::table('work_orders')->where('id', $wo->id)->update([
            'surat_jalan_number' => 'SJ-SWP-001',
            'gi_number' => '4900111222',
            'progress_jasa_locked' => true,
        ]);

        $this->actingAs($admin)->get('/sweeping-material')->assertOk();

        $this->actingAs($admin)
            ->post('/sweeping-material', [
                'wo_ids' => [$wo->id],
                'vendor_signature' => 'data:image/png;base64,VENDOR_SIG',
            ])
            ->assertSessionHas('success');

        $swp = Sweeping::query()->latest('created_at')->first();
        $this->assertNotNull($swp);
        $this->assertSame('DRAFT', $swp->status);
        $this->assertSame('data:image/png;base64,VENDOR_SIG', $swp->ttd_vendor_signature);

        $this->actingAs($admin)
            ->post("/sweeping-material/{$swp->id}/verify-pengawas", [
                'signature' => 'data:image/png;base64,PENGAWAS_SIG',
            ])
            ->assertSessionHas('success');

        $swp->refresh();
        $this->assertSame('DIVERIFIKASI_PENGAWAS', $swp->status);
        $this->assertSame('data:image/png;base64,PENGAWAS_SIG', $swp->ttd_pengawas_signature);

        $this->actingAs($admin)
            ->post("/sweeping-material/{$swp->id}/approve-gudang", [
                'gudang_signature' => 'data:image/png;base64,GUDANG_SIG',
                'asman_signature' => 'data:image/png;base64,ASMAN_SIG',
            ])
            ->assertSessionHas('success');

        $swp->refresh();
        $this->assertSame('DISETUJUI_GUDANG', $swp->status);
        $this->assertSame('data:image/png;base64,GUDANG_SIG', $swp->ttd_gudang_signature);
        $this->assertSame('data:image/png;base64,ASMAN_SIG', $swp->ttd_asman_signature);

        $this->actingAs($admin)->get("/sweeping-material/{$swp->id}/export")->assertOk();
    }

    public function test_master_data_khs_tariff_upsert(): void
    {
        $admin = User::query()->where('username', 'superadmin')->firstOrFail();

        $this->actingAs($admin)->get('/master-data')->assertOk();

        $this->actingAs($admin)
            ->post('/master-data/khs', [
                'paket' => 'Paket 1',
                'section' => 'JTM',
                'kode' => 'KHS-JTM-TEST-01',
                'desc' => 'Pemasangan Konstruksi TM-1 Tiang Beton 12m',
                'sat' => 'set',
                'harga_satuan' => 1250000,
                'tahun_berlaku' => '2026',
            ])
            ->assertSessionHas('success');

        $this->assertDatabaseHas('khs_catalog_overrides', [
            'kode' => 'KHS-JTM-TEST-01',
            'paket' => 'Paket 1',
            'harga_satuan' => 1250000,
        ]);

        // Super Admin full CRUD across Vendors, ULP, Penyulang, Material Contracts, and KHS delete
        $this->actingAs($admin)
            ->post('/master-data/vendors', [
                'name' => 'PT. MITRA CRUD TEST',
                'director' => 'Budi Santoso',
                'phone' => '08123456789',
                'email' => 'crud@mitra.test',
            ])
            ->assertSessionHas('success');
        $vendor = DB::table('vendors')->where('name', 'PT. MITRA CRUD TEST')->first();
        $this->assertNotNull($vendor);
        $this->actingAs($admin)->delete("/master-data/vendors/{$vendor->id}")->assertSessionHas('success');

        $this->actingAs($admin)
            ->post('/master-data/ulps', ['code' => 'ULP-TST', 'name' => 'ULP Uji CRUD'])
            ->assertSessionHas('success');
        $ulp = DB::table('ulps')->where('code', 'ULP-TST')->first();
        $this->assertNotNull($ulp);
        $this->actingAs($admin)->delete("/master-data/ulps/{$ulp->id}")->assertSessionHas('success');

        $this->actingAs($admin)
            ->post('/master-data/penyulangs', ['kode' => 'PYL-TST', 'name' => 'Penyulang Uji'])
            ->assertSessionHas('success');
        $pyl = DB::table('penyulangs')->where('kode', 'PYL-TST')->first();
        $this->assertNotNull($pyl);
        $this->actingAs($admin)->delete("/master-data/penyulangs/{$pyl->id}")->assertSessionHas('success');

        $this->actingAs($admin)
            ->post('/master-data/material-contracts', [
                'nota_dinas' => 'ND-TEST-01',
                'judul_pengadaan' => 'Pengadaan Uji',
                'nomor_spk' => 'SPK-MAT-TEST-01',
                'nama_vendor' => 'PT. PABRIKAN UJI',
                'nilai_spk' => 500000000,
            ])
            ->assertSessionHas('success');
        $mc = DB::table('material_contracts')->where('nomor_spk', 'SPK-MAT-TEST-01')->first();
        $this->assertNotNull($mc);
        $this->actingAs($admin)->delete("/master-data/material-contracts/{$mc->id}")->assertSessionHas('success');
    }
}

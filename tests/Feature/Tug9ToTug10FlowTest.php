<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Auth\Models\User;
use App\Modules\Sweeping\Models\Sweeping;
use App\Modules\Warehouse\Models\Stock;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class Tug9ToTug10FlowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);

        // Attach a material & jasa item to seeded approved WO-P1-2026-0001
        DB::table('wo_materials')->insert([
            'wo_id' => 'WO-P1-2026-0001',
            'idx' => 0,
            'kode' => '3070151',
            'material' => 'ISOLATOR;PINPOST;PORC;24KV;;12.5kN',
            'qty_reksis' => 10,
            'qty_allocated' => 0,
            'unit' => 'Buah',
            'harga_satuan' => 315000,
        ]);

        DB::table('wo_jasa')->insert([
            'wo_id' => 'WO-P1-2026-0001',
            'idx' => 0,
            'kode' => 'J-P1-02',
            'deskripsi' => 'Pemasangan Konstruksi SUTM',
            'qty_target' => 10,
            'qty_realisasi' => 0,
            'unit' => 'Set',
            'harga_satuan' => 1250000,
        ]);
    }

    public function test_tug9_sj_closeout_partial_tug10_and_sweeping_final_lock(): void
    {
        $pengawas = User::query()->where('username', 'pengawas.hasian')->firstOrFail();
        $vendor = User::query()->where('username', 'vendor.hilman')->firstOrFail();
        $gudang = User::query()->where('username', 'admingudang')->firstOrFail();

        $stockBefore = Stock::query()->findOrFail('3070151');
        $initialFisik = $stockBefore->qty_fisik;
        $initialAlokasi = $stockBefore->qty_alokasi;

        // 1. Reservasi SAP allocates 10 units
        $this->actingAs($pengawas)->post('/reservasi-material/WO-P1-2026-0001/reserve', [
            'reservation_number' => 'RSV-SAP-001',
            'items' => [['idx' => 0, 'qty_sap' => 10, 'qty_non_sap' => 0]],
        ])->assertSessionHas('success');

        $this->assertEquals($initialAlokasi + 10, Stock::query()->findOrFail('3070151')->qty_alokasi);

        // 2. Hold releases allocation; Unhold restores allocation
        $this->actingAs($pengawas)->post('/reservasi-material/WO-P1-2026-0001/hold', ['hold' => true])->assertSessionHas('success');
        $this->assertEquals($initialAlokasi, Stock::query()->findOrFail('3070151')->qty_alokasi);

        $this->actingAs($pengawas)->post('/reservasi-material/WO-P1-2026-0001/hold', ['hold' => false])->assertSessionHas('success');
        $this->assertEquals($initialAlokasi + 10, Stock::query()->findOrFail('3070151')->qty_alokasi);

        // 3. Vendor picks up 10 units via TUG-9 SJ
        $this->actingAs($vendor)->post('/vendor-ambil/WO-P1-2026-0001/pickup', [
            'surat_jalan_number' => 'SJ-TUG9-001',
            'items' => [['idx' => 0, 'qty_take' => 10]],
        ])->assertSessionHas('success');

        $this->assertEquals($initialFisik - 10, Stock::query()->findOrFail('3070151')->qty_fisik);
        $pickupId = (string) DB::table('vendor_pickup_transactions')->where('surat_jalan_number', 'SJ-TUG9-001')->value('id');

        // 4. Pengawas verifies SJ -> SESUAI, and locks Closeout Jasa
        $this->actingAs($pengawas)->post("/verifikasi-pengawas/sj/{$pickupId}/verify", ['status' => 'SESUAI'])->assertSessionHas('success');
        $this->actingAs($pengawas)->post('/verifikasi-pengawas/WO-P1-2026-0001/closeout', ['lock' => true])->assertSessionHas('success');

        // Vendor progress update is now blocked (VND-001)
        $this->actingAs($vendor)->post('/vendor-ambil/WO-P1-2026-0001/progress', [
            'jasa_items' => [['idx' => 0, 'qty_realisasi' => 10]],
        ])->assertSessionHas('error');

        // 5. Vendor submits TUG-10 return (5 installed, 5 returned) -> Pengawas approves -> Gudang accepts PARTIAL 3 of 5
        $this->actingAs($vendor)->post('/vendor-ambil/WO-P1-2026-0001/return', [
            'slip_retur_number' => 'TUG10-001',
            'items' => [['idx' => 0, 'qty_installed' => 5, 'qty_returned' => 5]],
        ])->assertSessionHas('success');

        $this->actingAs($pengawas)->post('/verifikasi-pengawas/WO-P1-2026-0001/approve-return')->assertSessionHas('success');

        $this->actingAs($gudang)->post('/mutasi-material/retur/WO-P1-2026-0001/accept', [
            'retur_gi_number' => 'GI-RET-001',
            'items' => [['idx' => 0, 'qty_returned_accepted' => 3, 'retur_condition_note' => '2 rusak, 3 layak rak']],
        ])->assertSessionHas('success');

        // Stock physical must increase by ONLY 3 (accepted), not 5!
        $this->assertEquals($initialFisik - 10 + 3, Stock::query()->findOrFail('3070151')->qty_fisik);

        // 6. Create Sweeping -> Verify Pengawas -> Gudang final approve HARD-BLOCKED because GI TUG-9 is empty (SWP-002)
        $this->actingAs($vendor)->post('/sweeping-material', ['wo_ids' => ['WO-P1-2026-0001']])->assertSessionHas('success');
        $sweeping = Sweeping::query()->firstOrFail();

        $this->actingAs($pengawas)->post("/sweeping-material/{$sweeping->id}/verify-pengawas")->assertSessionHas('success');
        $this->actingAs($gudang)->post("/sweeping-material/{$sweeping->id}/approve-gudang")->assertSessionHas('error');
        $this->assertSame('DIVERIFIKASI_PENGAWAS', $sweeping->fresh()?->status);

        // 7. Gudang records GI TUG-9 -> Now Gudang final Sweeping approval SUCCEEDS!
        $this->actingAs($gudang)->post("/mutasi-material/gi/{$pickupId}", ['gi_number' => '4900012345'])->assertSessionHas('success');
        $this->actingAs($gudang)->post("/sweeping-material/{$sweeping->id}/approve-gudang")->assertSessionHas('success');
        $this->assertSame('DISETUJUI_GUDANG', $sweeping->fresh()?->status);

        // 8. Final Lock: Gudang cannot edit GI (WH-GI-002) and Pengawas cannot unlock Closeout (SPV-001)
        $this->actingAs($gudang)->post("/mutasi-material/gi/{$pickupId}", ['gi_number' => '4900099999'])->assertSessionHas('error');
        $this->actingAs($pengawas)->post('/verifikasi-pengawas/WO-P1-2026-0001/closeout', ['lock' => false])->assertSessionHas('error');

        // 9. CSV Export works
        $this->actingAs($gudang)->get("/sweeping-material/{$sweeping->id}/export")->assertOk();
    }
}

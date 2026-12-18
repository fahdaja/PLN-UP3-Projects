<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Auth\Models\User;
use App\Modules\Warehouse\Models\Stock;
use App\Modules\WorkOrder\Models\WorkOrder;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AllModulesFeatureTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_all_16_application_pages_render_without_error_for_super_admin(): void
    {
        $admin = User::query()->where('username', 'superadmin')->firstOrFail();

        $pages = [
            '/dashboard',
            '/survey',
            '/pradaftung',
            '/daftung',
            '/wo',
            '/persetujuan-wo',
            '/reservasi-material',
            '/analisis-material',
            '/vendor-ambil',
            '/verifikasi-pengawas',
            '/stok-gudang',
            '/mutasi-material',
            '/sweeping-material',
            '/master-data',
            '/audit',
            '/pengaturan',
        ];

        foreach ($pages as $url) {
            $this->actingAs($admin)->get($url)->assertOk();
        }
    }

    public function test_rbac_blocks_unauthorized_roles_across_modules(): void
    {
        $surveyor = User::query()->where('username', 'surveyor')->firstOrFail();
        $vendor = User::query()->where('username', 'vendor.hilman')->firstOrFail();
        $gudang = User::query()->where('username', 'admingudang')->firstOrFail();

        $this->actingAs($surveyor)->get('/mutasi-material')->assertForbidden();
        $this->actingAs($surveyor)->get('/pengaturan')->assertForbidden();

        $this->actingAs($vendor)->get('/survey')->assertForbidden();
        $this->actingAs($vendor)->get('/persetujuan-wo')->assertForbidden();
        $this->actingAs($vendor)->get('/master-data')->assertForbidden();

        $this->actingAs($gudang)->get('/survey')->assertForbidden();
        $this->actingAs($gudang)->get('/pengaturan')->assertForbidden();
    }

    public function test_work_order_reject_and_resubmit_flow(): void
    {
        $asman = User::query()->where('username', 'asman.konstruksi')->firstOrFail();
        $adminWo = User::query()->where('username', 'adminwo')->firstOrFail();

        // WO-TB-2026-0002 is seeded as PENDING
        $this->actingAs($asman)->post('/persetujuan-wo/WO-TB-2026-0002/reject', [
            'reason' => 'Perlu koreksi volume tiang',
        ])->assertSessionHas('success');

        $this->assertSame('REJECTED', WorkOrder::query()->findOrFail('WO-TB-2026-0002')->approval_status);

        $this->actingAs($adminWo)->post('/wo/WO-TB-2026-0002/resubmit')->assertSessionHas('success');
        $this->assertSame('PENDING', WorkOrder::query()->findOrFail('WO-TB-2026-0002')->approval_status);
    }

    public function test_reservation_material_substitution_and_stock_adjustment(): void
    {
        $pengawas = User::query()->where('username', 'pengawas.hasian')->firstOrFail();
        $gudang = User::query()->where('username', 'admingudang')->firstOrFail();

        DB::table('wo_materials')->insert([
            'wo_id' => 'WO-P1-2026-0001',
            'idx' => 0,
            'kode' => '3070151',
            'material' => 'ISOLATOR PINPOST',
            'qty_reksis' => 5,
            'qty_allocated' => 0,
            'unit' => 'Buah',
        ]);

        $this->actingAs($pengawas)->post('/reservasi-material/WO-P1-2026-0001/substitute', [
            'idx' => 0,
            'new_code' => '3070160',
            'new_material' => 'ISOLATOR STRAIN 70kN',
            'reason' => 'Stok pengganti spesifikasi setara',
        ])->assertSessionHas('success');

        $this->assertDatabaseHas('wo_materials', [
            'wo_id' => 'WO-P1-2026-0001',
            'idx' => 0,
            'kode' => '3070160',
            'is_replaced' => true,
        ]);

        $this->actingAs($gudang)->post('/stok-gudang/1030075/adjust', [
            'qty_fisik' => 12,
        ])->assertSessionHas('success');

        $this->assertSame('Aman', Stock::query()->findOrFail('1030075')->status);
    }

    public function test_sync_module_enforces_rbac_and_optimistic_concurrency_409(): void
    {
        $surveyor = User::query()->where('username', 'surveyor')->firstOrFail();
        $gudang = User::query()->where('username', 'admingudang')->firstOrFail();

        $this->actingAs($surveyor)->getJson('/sync/versions')
            ->assertOk()
            ->assertJsonStructure(['versions', 'request_id']);

        // Surveyor cannot write 'stocks' slice -> HTTP 403 SYN-001
        $this->actingAs($surveyor)->postJson('/sync', [
            'slice' => 'stocks',
            'expected_version' => 1,
            'delta' => ['code' => '1030075'],
        ])->assertForbidden()->assertJsonPath('error_code', 'SYN-001');

        // Gudang writes 'stocks' v1 -> bumps to v2
        $this->actingAs($gudang)->postJson('/sync', [
            'slice' => 'stocks',
            'expected_version' => 1,
            'delta' => ['code' => '1030075', 'qty_fisik' => 15],
        ])->assertOk()->assertJsonPath('version', 2);

        // Stale client sending v1 -> HTTP 409 SYN-002
        $this->actingAs($gudang)->postJson('/sync', [
            'slice' => 'stocks',
            'expected_version' => 1,
            'delta' => ['code' => '1030075', 'qty_fisik' => 9],
        ])->assertStatus(409)->assertJsonPath('error_code', 'SYN-002');
    }

    public function test_super_admin_can_create_and_toggle_user_in_settings(): void
    {
        $admin = User::query()->where('username', 'superadmin')->firstOrFail();

        $this->actingAs($admin)->post('/pengaturan/users', [
            'name' => 'Petugas Baru',
            'username' => 'petugas.baru',
            'password' => 'secret123',
            'role' => 'Admin Survey',
            'unit' => 'ULP Pandeglang',
        ])->assertSessionHas('success');

        $created = User::query()->where('username', 'petugas.baru')->firstOrFail();
        $this->actingAs($admin)->post("/pengaturan/users/{$created->id}/toggle-status")->assertSessionHas('success');
        $this->assertSame('NONAKTIF', $created->fresh()?->status);
    }
}

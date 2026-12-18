<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Auth\Models\User;
use App\Modules\Sweeping\Models\Sweeping;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class ActionAuthorizationAndIdorTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_vendor_cannot_perform_pengawas_gudang_or_reservation_actions(): void
    {
        $vendor = User::query()->where('role', 'Vendor')->firstOrFail();
        $wo = DB::table('work_orders')->where('approval_status', 'APPROVED')->first();
        $this->assertNotNull($wo);
        $stock = DB::table('stocks')->first();
        $this->assertNotNull($stock);

        // Vendor can view supervision/stocks/reservation pages, but MUST get 403 on write actions
        $this->actingAs($vendor)->post("/verifikasi-pengawas/{$wo->id}/closeout", ['lock' => true])->assertForbidden();
        $this->actingAs($vendor)->post("/verifikasi-pengawas/{$wo->id}/approve-return", [])->assertForbidden();
        $this->actingAs($vendor)->post("/stok-gudang/{$stock->code}/adjust", ['qty_fisik' => 999])->assertForbidden();
        $this->actingAs($vendor)->post("/reservasi-material/{$wo->id}/hold", ['hold' => true])->assertForbidden();
    }

    public function test_vendor_cannot_verify_or_final_approve_sweeping(): void
    {
        $admin = User::query()->where('username', 'superadmin')->firstOrFail();
        $vendor = User::query()->where('role', 'Vendor')->firstOrFail();
        $wo = DB::table('work_orders')->where('approval_status', 'APPROVED')->first();
        $this->assertNotNull($wo);

        DB::table('work_orders')->where('id', $wo->id)->update([
            'surat_jalan_number' => 'SJ-AUTH-01',
            'gi_number' => '4900555111',
            'progress_jasa_locked' => true,
        ]);

        $this->actingAs($admin)->post('/sweeping-material', ['wo_ids' => [$wo->id]])->assertSessionHas('success');
        $swp = Sweeping::query()->latest('created_at')->firstOrFail();

        // Vendor MUST be blocked from Pengawas verify and Gudang approve
        $this->actingAs($vendor)->post("/sweeping-material/{$swp->id}/verify-pengawas", [])->assertForbidden();
        $this->actingAs($vendor)->post("/sweeping-material/{$swp->id}/approve-gudang", [])->assertForbidden();
    }

    public function test_vendor_idor_blocked_on_other_vendors_work_order_and_hold_wo_blocked(): void
    {
        $vendor = User::query()->where('role', 'Vendor')->firstOrFail();
        $wo = DB::table('work_orders')->where('approval_status', 'APPROVED')->first();
        $this->assertNotNull($wo);

        // Assign WO to a DIFFERENT vendor -> must return 403 IDOR block
        DB::table('work_orders')->where('id', $wo->id)->update(['vendor' => 'PT VENDOR LAIN BEDA']);

        $this->actingAs($vendor)
            ->post("/vendor-ambil/{$wo->id}/pickup", [
                'surat_jalan_number' => 'SJ-IDOR-001',
                'items' => [['idx' => 0, 'qty_take' => 1]],
            ])
            ->assertForbidden();

        // Now assign WO to this vendor, but put it on HOLD -> must block with VND-002 error flash
        DB::table('work_orders')->where('id', $wo->id)->update([
            'vendor' => (string) $vendor->vendor_name,
            'is_hold' => true,
        ]);

        $this->actingAs($vendor)
            ->post("/vendor-ambil/{$wo->id}/pickup", [
                'surat_jalan_number' => 'SJ-HOLD-001',
                'items' => [['idx' => 0, 'qty_take' => 1]],
            ])
            ->assertSessionHas('error');
    }

    public function test_admin_wo_cannot_self_approve_work_order(): void
    {
        $adminWo = User::query()->where('role', 'Admin WO')->firstOrFail();
        $wo = DB::table('work_orders')->first();
        $this->assertNotNull($wo);

        $this->actingAs($adminWo)
            ->post("/persetujuan-wo/{$wo->id}/approve", [
                'signature' => 'data:image/png;base64,FAKE',
            ])
            ->assertForbidden();
    }

    public function test_supervision_approve_return_enforces_precondition(): void
    {
        $pengawas = User::query()->where('role', 'Pengawas')->firstOrFail();
        $wo = DB::table('work_orders')->where('approval_status', 'APPROVED')->first();
        $this->assertNotNull($wo);

        DB::table('work_orders')->where('id', $wo->id)->update(['retur_status' => null]);

        $this->actingAs($pengawas)
            ->post("/verifikasi-pengawas/{$wo->id}/approve-return", [])
            ->assertSessionHas('error');
    }

    public function test_dashboard_renders_distinct_role_workspace_for_all_8_roles(): void
    {
        $roles = [
            'Super Admin' => 'Dashboard Eksekutif PROMOTOR',
            'Admin Survey' => 'Dashboard Survey & Geotagging',
            'Admin Daftung' => 'Dashboard AP2T & Daftar Tunggu',
            'Admin WO' => 'Dashboard Penerbitan Work Order',
            'Approval' => 'Dashboard Persetujuan Asman Konstruksi',
            'Pengawas' => 'Dashboard Pengawas Lapangan',
            'Vendor' => 'Portal Eksekusi Vendor',
            'Admin Gudang' => 'Dashboard Logistik & Gudang Material',
        ];

        foreach ($roles as $roleName => $expectedTitlePrefix) {
            $user = User::query()->where('role', $roleName)->first();
            $this->assertNotNull($user, "User untuk role {$roleName} tidak ditemukan di seeder.");

            $response = $this->actingAs($user)->get('/dashboard');
            $response->assertOk();
            $this->assertStringContainsString(
                $expectedTitlePrefix,
                html_entity_decode((string) $response->getContent(), ENT_QUOTES, 'UTF-8')
            );
        }
    }
}

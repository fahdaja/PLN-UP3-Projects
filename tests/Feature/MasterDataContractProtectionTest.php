<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Auth\Models\User;
use App\Modules\MasterData\Models\Contract;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MasterDataContractProtectionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_admin_can_create_contract(): void
    {
        $admin = User::query()->where('username', 'superadmin')->firstOrFail();

        $response = $this->actingAs($admin)->post('/master-data/contracts', [
            'spk_number' => '0099.PJ/DAN.02.03/UP3-BTS/2026',
            'title' => 'Kontrak Uji KHS Paket 1',
            'vendor_id' => 'v-1',
            'jenis_pekerjaan' => 'Paket 1',
            'tipe_pengadaan' => 'JASA',
            'total_pagu' => 1250000000,
            'valid_from' => '01 Jan 2026',
            'valid_to' => '31 Des 2026',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('contracts', [
            'spk_number' => '0099.PJ/DAN.02.03/UP3-BTS/2026',
        ]);
    }

    public function test_contract_linked_to_active_wo_cannot_be_deleted(): void
    {
        $admin = User::query()->where('username', 'superadmin')->firstOrFail();

        // c-1 is linked to active WO-P1-2026-0001 in DatabaseSeeder
        $response = $this->actingAs($admin)->delete('/master-data/contracts/c-1');

        $response->assertRedirect();
        $response->assertSessionHas('error');
        $this->assertNotNull(Contract::query()->find('c-1'));
    }

    public function test_unused_contract_can_be_deleted(): void
    {
        $admin = User::query()->where('username', 'superadmin')->firstOrFail();

        // c-2 has no active WO in seed
        $response = $this->actingAs($admin)->delete('/master-data/contracts/c-2');

        $response->assertRedirect();
        $response->assertSessionHas('success');
        $this->assertNull(Contract::query()->find('c-2'));
    }
}

<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Auth\Models\User;
use App\Modules\Daftung\Models\Daftung;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DaftungMonitoringTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_daftung_page_loads_with_work_orders_and_protects_linked_delete(): void
    {
        $adminDaftung = User::query()->where('username', 'admindaftung')->firstOrFail();

        $this->actingAs($adminDaftung)->get('/daftung')->assertOk();

        // Toggle NIDI/SLO
        $this->actingAs($adminDaftung)->post('/daftung/DFT-2026-0001/readiness', [
            'nidi' => true,
            'slo' => false,
        ])->assertSessionHas('success');

        $this->assertFalse(Daftung::query()->findOrFail('DFT-2026-0001')->slo);

        // DFT-2026-0001 has seeded WOs -> delete must be blocked (DFT-004)
        $this->actingAs($adminDaftung)->delete('/daftung/DFT-2026-0001')->assertSessionHas('error');
        $this->assertNotNull(Daftung::query()->find('DFT-2026-0001'));

        // Unlinked Daftung can be deleted cleanly
        Daftung::query()->create([
            'id' => 'DFT-TEMP-9999',
            'idpel' => '532119999999',
            'customer_name' => 'PELANGGAN UJI HAPUS',
            'source' => 'Manual',
            'wo_issued' => 'Belum',
            'nidi' => false,
            'slo' => false,
            'status' => 'Siap Terbit WO',
        ]);

        $this->actingAs($adminDaftung)->delete('/daftung/DFT-TEMP-9999')->assertSessionHas('success');
        $this->assertNull(Daftung::query()->find('DFT-TEMP-9999'));
    }
}

<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Auth\Models\User;
use App\Modules\Daftung\Models\Daftung;
use App\Modules\Survey\Models\Survey;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PradaftungAp2tTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_ap2t_verification_tracks_name_change_payment_status_and_role_guards(): void
    {
        $surveyor = User::query()->where('username', 'surveyor')->firstOrFail();
        $adminDaftung = User::query()->where('username', 'admindaftung')->firstOrFail();

        // 1. Admin Survey cannot access or verify AP2T (blocked 403 at middleware)
        $this->actingAs($surveyor)->post('/pradaftung/SRV-2026-0002/verify', [
            'payment_status' => 'Sudah Bayar',
        ])->assertForbidden();

        // 2. Admin Daftung saves Belum Bayar -> does NOT create Daftung yet
        $this->actingAs($adminDaftung)->post('/pradaftung/SRV-2026-0002/verify', [
            'idpel' => '532110049021',
            'payment_status' => 'Belum Bayar',
            'nidi' => true,
            'slo' => false,
        ])->assertSessionHas('success');

        $this->assertNull(Daftung::query()->where('survey_id', 'SRV-2026-0002')->first());

        // 3. Admin Daftung verifies Sudah Bayar with Name Change -> preserves original_customer_name & creates Daftung
        $this->actingAs($adminDaftung)->post('/pradaftung/SRV-2026-0002/verify', [
            'idpel' => '532110049021',
            'is_name_changed' => true,
            'new_customer_name' => 'PT. GRIYA RANGKAS INDAH SEJAHTERA',
            'daya_baru' => '66.000 VA',
            'location' => 'Maja Baru, Kab. Lebak',
            'payment_status' => 'Sudah Bayar',
            'payment_date' => '2026-12-17',
            'nidi' => true,
            'slo' => true,
        ])->assertSessionHas('success');

        $survey = Survey::query()->findOrFail('SRV-2026-0002');
        $this->assertSame('PT. GRIYA RANGKAS INDAH SEJAHTERA', $survey->customer_name);
        $this->assertSame('PERUM GRIYA RANGKAS INDAH', $survey->original_customer_name);
        $this->assertTrue((bool) $survey->is_name_changed);
        $this->assertSame('Sudah Bayar', $survey->payment_status);

        $daftung = Daftung::query()->where('survey_id', 'SRV-2026-0002')->firstOrFail();
        $this->assertSame('PT. GRIYA RANGKAS INDAH SEJAHTERA', $daftung->customer_name);
        $this->assertTrue($daftung->nidi);
        $this->assertTrue($daftung->slo);

        // 4. Revision is blocked on SRV-2026-0001 because it already has Work Order (DFT-002)
        $this->actingAs($adminDaftung)->post('/pradaftung/SRV-2026-0001/reject', [
            'reason' => 'Coba revisi padahal sudah ada WO',
        ])->assertSessionHas('error');
    }
}

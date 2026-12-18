<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Auth\Models\User;
use App\Modules\Daftung\Models\Daftung;
use App\Modules\Survey\Models\Survey;
use App\Modules\WorkOrder\Models\WorkOrder;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SurveyToWoApprovalFlowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_end_to_end_survey_ap2t_daftung_wo_and_asman_approval(): void
    {
        $surveyor = User::query()->where('username', 'surveyor')->firstOrFail();
        $adminDaftung = User::query()->where('username', 'admindaftung')->firstOrFail();
        $adminWo = User::query()->where('username', 'adminwo')->firstOrFail();
        $asman = User::query()->where('username', 'asman.konstruksi')->firstOrFail();

        // 1. Surveyor creates Survey
        $this->actingAs($surveyor)->post('/survey', [
            'customer_name' => 'PT. CAHAYA LISTRIK BANTEN',
            'job_type' => 'Pasang Baru TM',
            'location' => 'Cimarga, Lebak',
            'ulp' => 'ULP Rangkasbitung',
            'penyulang' => 'CITRA',
            'daya' => '240000 VA',
            'tarif' => 'I-2',
            'kapasitas_trafo' => '250 kVA',
        ])->assertRedirect();

        $survey = Survey::query()->where('customer_name', 'PT. CAHAYA LISTRIK BANTEN')->firstOrFail();

        // 2. Add JTM pole
        $this->actingAs($surveyor)->post("/survey/{$survey->id}/poles", [
            'network_type' => 'JTM',
            'pole_type' => '12/200',
            'std' => 'TM - 1B',
            'conductor_length' => 120,
            'qty' => 2,
            'lat' => -6.361,
            'lng' => 106.251,
        ])->assertRedirect();

        $this->assertEquals(1, $survey->poles()->count());

        // 3. Submit Survey to AP2T queue
        $this->actingAs($surveyor)->post("/survey/{$survey->id}/submit-ap2t")->assertRedirect();
        $this->assertSame('Masuk Antrean AP2T', $survey->fresh()?->status);

        // 4. Staged lock prevents Surveyor from adding pole while in AP2T queue
        $this->actingAs($surveyor)->post("/survey/{$survey->id}/poles", [
            'network_type' => 'JTM',
            'pole_type' => '12/200',
            'std' => 'TM - 2B',
            'conductor_length' => 40,
            'qty' => 1,
        ])->assertSessionHas('error');

        // 5. Admin Daftung verifies AP2T -> creates Daftung
        $this->actingAs($adminDaftung)->post("/pradaftung/{$survey->id}/verify", [
            'idpel' => '532110099881',
        ])->assertRedirect();

        $daftung = Daftung::query()->where('survey_id', $survey->id)->firstOrFail();
        $this->assertSame('532110099881', $daftung->idpel);

        // 6. Admin WO issues Paket 1 Work Order
        $this->actingAs($adminWo)->post('/wo', [
            'daftung_id' => $daftung->id,
            'contract_id' => 'c-1',
            'category' => 'Paket 1',
            'supervisor1' => 'Hasian Sitorus',
        ])->assertRedirect();

        $wo = WorkOrder::query()->where('daftung_id', $daftung->id)->firstOrFail();
        $this->assertSame('PENDING', $wo->approval_status);
        $this->assertGreaterThan(0, $wo->materials()->count());
        $this->assertGreaterThan(0, $wo->jasaItems()->count());

        // 7. Volume revision before approval succeeds
        $this->actingAs($adminWo)->post("/wo/{$wo->id}/volume", [
            'materials' => [['idx' => 0, 'qty_reksis' => 400]],
        ])->assertSessionHas('success');

        // 8. Asman approves WO with digital signature
        $this->actingAs($asman)->post("/persetujuan-wo/{$wo->id}/approve", [
            'signature' => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
            'notes' => 'Disetujui sesuai RAB KHS',
        ])->assertRedirect();

        $wo->refresh();
        $this->assertSame('APPROVED', $wo->approval_status);
        $this->assertSame('Konstruksi', $wo->status);

        // 9. Volume edit after approval is blocked for non-Super-Admin
        $this->actingAs($adminWo)->post("/wo/{$wo->id}/volume", [
            'materials' => [['idx' => 0, 'qty_reksis' => 999]],
        ])->assertSessionHas('error');

        // 10. Audit & Settings pages render cleanly for authorized roles
        $superAdmin = User::query()->where('username', 'superadmin')->firstOrFail();
        $this->actingAs($superAdmin)->get('/audit')->assertOk();
        $this->actingAs($superAdmin)->get('/pengaturan')->assertOk();
    }
}

<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Auth\Models\User;
use App\Modules\Survey\Models\Survey;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SurveyWizardTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_wizard_saves_5_steps_with_non_line_rule_and_lock_enforcement(): void
    {
        $surveyor = User::query()->where('username', 'surveyor')->firstOrFail();

        // 1. Create survey with JTM line pole, JTM non-line (STAYSET), and JTR pole in one atomic request
        $this->actingAs($surveyor)->post('/survey', [
            'customer_name' => 'PERUM BANTEN INDAH 15 x 1.300 VA',
            'nama_dasar' => 'PERUM BANTEN INDAH',
            'jumlah_unit' => 15,
            'daya_per_unit' => '1.300 VA',
            'job_type' => 'Pasang Baru',
            'daya_baru' => '197.000 VA',
            'tarif_baru' => 'R-2',
            'location' => 'Cibadak, Rangkasbitung, Kabupaten Lebak',
            'ulp' => 'ULP Rangkasbitung',
            'penyulang' => 'CITRA',
            'gardu_induk' => 'RANGKASBITUNG BARU (ONA)',
            'perluasan_jtm' => 'YA',
            'perluasan_jtr' => 'YA',
            'tipe_gardu' => 'Gardu Portal',
            'kapasitas_trafo' => '250 kVA',
            'poles' => [
                ['network_type' => 'JTM', 'pole_status' => 'Baru', 'pole_type' => '12/200', 'std' => 'TM - 1B', 'conductor_length' => 80, 'qty' => 1],
                ['network_type' => 'JTM', 'pole_status' => 'Baru', 'pole_type' => '12/200', 'std' => 'STAYSET', 'conductor_length' => 99, 'qty' => 1],
                ['network_type' => 'JTR', 'pole_status' => 'Eksisting', 'pole_type' => '9/200', 'std' => 'TR - 1B', 'conductor_length' => 45, 'qty' => 1],
            ],
        ])->assertSessionHas('success');

        $survey = Survey::query()->where('nama_dasar', 'PERUM BANTEN INDAH')->with('poles')->firstOrFail();
        $this->assertEquals(3, $survey->poles->count());

        // Non-line TM construction (STAYSET) must force conductor_length = 0 & empty pole_type
        $stayset = $survey->poles->firstWhere('std', 'STAYSET');
        $this->assertNotNull($stayset);
        $this->assertEquals(0.0, $stayset->conductor_length);
        $this->assertSame('', $stayset->pole_type);

        // 2. Edit survey while still Draf -> succeeds, then submit to AP2T
        $this->actingAs($surveyor)->put("/survey/{$survey->id}", [
            'customer_name' => 'PERUM BANTEN INDAH REVISI 15 x 1.300 VA',
            'nama_dasar' => 'PERUM BANTEN INDAH REVISI',
            'job_type' => 'Pasang Baru',
            'location' => 'Cibadak, Kabupaten Lebak',
            'submit_ap2t' => true,
        ])->assertSessionHas('success');

        $this->assertSame('Masuk Antrean AP2T', $survey->fresh()?->status);

        // 3. Edit & Delete now blocked by SurveyLockGuard (SRV-001)
        $this->actingAs($surveyor)->put("/survey/{$survey->id}", [
            'customer_name' => 'SHOULD FAIL',
            'job_type' => 'Pasang Baru',
            'location' => 'Lebak',
        ])->assertSessionHas('error');

        $this->actingAs($surveyor)->delete("/survey/{$survey->id}")->assertSessionHas('error');
        $this->assertNotNull(Survey::query()->find($survey->id));
    }
}

<?php

declare(strict_types=1);

namespace App\Modules\Survey\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Survey\Exceptions\SurveyException;
use App\Modules\Survey\Models\Survey;
use App\Modules\Survey\Services\SurveyLockGuard;
use Illuminate\Support\Facades\DB;

final class UpdateSurveyAction
{
    public function __construct(
        private readonly SurveyLockGuard $lockGuard,
        private readonly AuditRecorder $audit,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function execute(string $surveyId, array $data, User $actor): Survey
    {
        return DB::transaction(function () use ($surveyId, $data, $actor): Survey {
            $survey = Survey::query()->where('id', $surveyId)->lockForUpdate()->first();
            if ($survey === null) {
                throw SurveyException::notFound($surveyId);
            }

            $lock = $this->lockGuard->check($survey, $actor->roleEnum());
            if (! $lock['editable']) {
                throw SurveyException::locked($surveyId, (string) $lock['reason']);
            }

            $submitAp2t = (bool) ($data['submit_ap2t'] ?? false);
            $lat = isset($data['latitude']) && $data['latitude'] !== '' ? (float) $data['latitude'] : $survey->latitude;
            $lng = isset($data['longitude']) && $data['longitude'] !== '' ? (float) $data['longitude'] : $survey->longitude;

            $survey->fill([
                'customer_name' => (string) $data['customer_name'],
                'nama_dasar' => $data['nama_dasar'] ?? $survey->nama_dasar,
                'jumlah_unit' => isset($data['jumlah_unit']) ? (int) $data['jumlah_unit'] : null,
                'daya_per_unit' => $data['daya_per_unit'] ?? null,
                'idpel' => $data['idpel'] ?? $survey->idpel,
                'job_type' => (string) $data['job_type'],
                'status' => $submitAp2t ? 'Masuk Antrean AP2T' : $survey->status,

                'location' => (string) $data['location'],
                'address' => $data['address'] ?? $survey->address,
                'kampung' => $data['kampung'] ?? null,
                'desa' => $data['desa'] ?? null,
                'kecamatan' => $data['kecamatan'] ?? null,
                'kabupaten' => $data['kabupaten'] ?? null,
                'latitude' => $lat,
                'longitude' => $lng,
                'coord_str' => ($lat !== null && $lng !== null) ? sprintf('%.5f, %.5f', $lat, $lng) : null,
                'officer_name' => $data['officer_name'] ?? $survey->officer_name,

                'daya_lama' => $data['daya_lama'] ?? null,
                'tarif_lama' => $data['tarif_lama'] ?? null,
                'daya_baru' => $data['daya_baru'] ?? ($data['daya'] ?? null),
                'tarif_baru' => $data['tarif_baru'] ?? ($data['tarif'] ?? null),
                'daya' => $data['daya_baru'] ?? ($data['daya'] ?? null),
                'tarif' => $data['tarif_baru'] ?? ($data['tarif'] ?? null),

                'gardu_induk' => $data['gardu_induk'] ?? null,
                'penyulang' => $data['penyulang'] ?? null,
                'gardu' => $data['gardu'] ?? null,
                'ulp' => $data['ulp'] ?? null,
                'perluasan_jtm' => $data['perluasan_jtm'] ?? null,
                'tipe_gardu' => $data['tipe_gardu'] ?? null,
                'kapasitas_trafo' => $data['kapasitas_trafo'] ?? null,
                'jumlah_kabel_naik' => $data['jumlah_kabel_naik'] ?? null,
                'perluasan_jtr' => $data['perluasan_jtr'] ?? null,
                'trafo_lama' => $data['trafo_lama'] ?? null,
                'trafo_baru' => $data['trafo_baru'] ?? null,
                'jenis_pekerjaan_gardu' => $data['jenis_pekerjaan_gardu'] ?? null,
                'jumlah_kubikel_lbs' => $data['jumlah_kubikel_lbs'] ?? null,

                'location_photos' => is_array($data['location_photos'] ?? null) ? $data['location_photos'] : ($survey->location_photos ?? []),
            ]);
            if ($submitAp2t) {
                $survey->revisi_reason = null;
            }
            $survey->save();

            if (is_array($data['poles'] ?? null)) {
                CreateSurveyAction::syncPoles($survey->id, $data['poles']);
            }

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'Survey',
                activity: "Memperbarui data survey {$survey->customer_name}",
                object: $survey->id,
                source: 'Survey',
            );

            return $survey;
        });
    }
}

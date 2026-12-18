<?php

declare(strict_types=1);

namespace App\Modules\Survey\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Survey\Models\Survey;
use App\Modules\Survey\Models\SurveyPole;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

final class CreateSurveyAction
{
    private const NON_LINE_TM = [
        'GARDUCANTOLDISTRIBUSI', 'GARDUCANTOLKHUSUS', 'GARDUPORTALDISTRIBUSI',
        'GARDUPORTALKHUSUS', 'GARDUPORTALRMU', 'GARDUBETON',
        'STAYSET', 'KONTRAMASK', 'COAFTAK',
    ];

    private const NON_LINE_TR = ['PEMBUMIANTR', 'STAYSETTR'];

    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function execute(array $data, User $actor): Survey
    {
        return DB::transaction(function () use ($data, $actor): Survey {
            $year = now()->format('Y');
            $count = Survey::query()->lockForUpdate()->get(['id'])->count() + 1;
            $id = sprintf('SRV-%s-%04d', $year, $count);
            while (Survey::query()->where('id', $id)->exists()) {
                $count++;
                $id = sprintf('SRV-%s-%04d', $year, $count);
            }

            $submitAp2t = (bool) ($data['submit_ap2t'] ?? false);
            $lat = isset($data['latitude']) && $data['latitude'] !== '' ? (float) $data['latitude'] : -6.3592;
            $lng = isset($data['longitude']) && $data['longitude'] !== '' ? (float) $data['longitude'] : 106.2481;

            $survey = Survey::query()->create([
                'id' => $id,
                'customer_name' => (string) $data['customer_name'],
                'nama_dasar' => $data['nama_dasar'] ?? null,
                'jumlah_unit' => isset($data['jumlah_unit']) ? (int) $data['jumlah_unit'] : null,
                'daya_per_unit' => $data['daya_per_unit'] ?? null,
                'idpel' => $data['idpel'] ?? null,
                'job_type' => (string) $data['job_type'],
                'status' => $submitAp2t ? 'Masuk Antrean AP2T' : 'Draf',
                'created_at_label' => now()->format('d M Y H:i'),

                'location' => (string) $data['location'],
                'address' => $data['address'] ?? null,
                'kampung' => $data['kampung'] ?? null,
                'desa' => $data['desa'] ?? null,
                'kecamatan' => $data['kecamatan'] ?? null,
                'kabupaten' => $data['kabupaten'] ?? null,
                'latitude' => $lat,
                'longitude' => $lng,
                'coord_str' => sprintf('%.5f, %.5f', $lat, $lng),
                'officer_name' => $data['officer_name'] ?? $actor->name,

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

                'location_photos' => is_array($data['location_photos'] ?? null) ? $data['location_photos'] : [],
                'is_offline_draft' => (bool) ($data['is_offline_draft'] ?? false),
            ]);

            $poles = is_array($data['poles'] ?? null) ? $data['poles'] : [];
            self::syncPoles($survey->id, $poles);

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'Survey',
                activity: ($submitAp2t ? 'Membuat & mengajukan ke AP2T' : 'Membuat draf')." survey {$survey->customer_name} (".count($poles).' tiang)',
                object: $survey->id,
                source: 'Survey',
            );

            Log::channel('survey')->info('Survey created', [
                'module' => 'Survey',
                'action' => 'create_survey',
                'survey_id' => $survey->id,
                'poles_count' => count($poles),
                'user_id' => $actor->id,
            ]);

            return $survey;
        });
    }

    /**
     * @param  list<array<string, mixed>>  $poles
     */
    public static function syncPoles(string $surveyId, array $poles): void
    {
        SurveyPole::query()->where('survey_id', $surveyId)->delete();

        $tmCounter = 0;
        $trCounter = 0;
        foreach ($poles as $idx => $p) {
            $network = strtoupper((string) ($p['network_type'] ?? 'JTM'));
            $isJtr = $network === 'JTR';
            $poleId = $isJtr ? 'TR-'.(++$trCounter) : 'TM-'.(++$tmCounter);

            $std = (string) ($p['std'] ?? ($isJtr ? 'TR - 1B' : 'TM - 1B'));
            $normKey = strtoupper((string) preg_replace('/\s+/', '', $std));
            $isNonLine = $isJtr
                ? in_array($normKey, self::NON_LINE_TR, true)
                : in_array($normKey, self::NON_LINE_TM, true);

            $conductorLength = $isNonLine ? 0.0 : (float) ($p['conductor_length'] ?? 0);
            $pLat = isset($p['lat']) && $p['lat'] !== '' ? (float) $p['lat'] : null;
            $pLng = isset($p['lng']) && $p['lng'] !== '' ? (float) $p['lng'] : null;

            SurveyPole::query()->create([
                'survey_id' => $surveyId,
                'id' => $poleId,
                'idx' => $idx,
                'name' => (string) ($p['name'] ?? "Tiang {$poleId}"),
                'std' => $std,
                'network_type' => $network,
                'pole_status' => (string) ($p['pole_status'] ?? 'Baru'),
                'pole_type' => $isNonLine ? '' : (string) ($p['pole_type'] ?? ($isJtr ? '9/200' : '12/200')),
                'tm_construction' => $isJtr ? null : $std,
                'tr_construction' => $isJtr ? $std : null,
                'a3cs' => $isJtr ? null : ($p['a3cs'] ?? 'A3CS 150mm2'),
                'lv_twisted' => $isJtr ? ($p['lv_twisted'] ?? 'NFA2X-T 3x70+1x70') : null,
                'conductor_length' => $conductorLength,
                'qty' => max(1, (int) ($p['qty'] ?? 1)),
                'lat' => $pLat,
                'lng' => $pLng,
                'coord_str' => ($pLat !== null && $pLng !== null) ? sprintf('%.5f, %.5f', $pLat, $pLng) : '',
                'note' => (string) ($p['note'] ?? ''),
            ]);
        }
    }
}

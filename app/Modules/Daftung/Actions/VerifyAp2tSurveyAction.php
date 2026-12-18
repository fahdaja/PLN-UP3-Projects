<?php

declare(strict_types=1);

namespace App\Modules\Daftung\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Daftung\Exceptions\DaftungException;
use App\Modules\Daftung\Models\Daftung;
use App\Support\Enums\Role;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

final class VerifyAp2tSurveyAction
{
    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function execute(string $surveyId, array $data, User $actor): ?Daftung
    {
        $role = $actor->roleEnum();
        if (! in_array($role, [Role::SUPER_ADMIN, Role::ADMIN_DAFTUNG], true)) {
            throw DaftungException::verificationForbidden($actor->role);
        }

        return DB::transaction(function () use ($surveyId, $data, $actor): ?Daftung {
            $survey = DB::table('surveys')->where('id', $surveyId)->lockForUpdate()->first();
            if ($survey === null) {
                throw DaftungException::surveyNotFound($surveyId);
            }

            $paymentStatus = (string) ($data['payment_status'] ?? 'Sudah Bayar');
            $isPaid = $paymentStatus === 'Sudah Bayar';
            $paymentDate = $isPaid
                ? (trim((string) ($data['payment_date'] ?? '')) ?: now()->format('Y-m-d'))
                : null;

            $isNameChangedFlag = (bool) ($data['is_name_changed'] ?? false);
            $newName = trim((string) ($data['new_customer_name'] ?? ''));
            $originalName = (string) ($survey->original_customer_name ?? $survey->customer_name);

            $effectiveName = ($isNameChangedFlag && $newName !== '')
                ? $newName
                : (string) $survey->customer_name;
            $nameDiffers = $isNameChangedFlag && $effectiveName !== $originalName;

            $effectiveDaya = ($isNameChangedFlag && trim((string) ($data['daya_baru'] ?? '')) !== '')
                ? trim((string) $data['daya_baru'])
                : ($survey->daya_baru ?? $survey->daya);

            $effectiveLocation = ($isNameChangedFlag && trim((string) ($data['location'] ?? '')) !== '')
                ? trim((string) $data['location'])
                : (string) $survey->location;

            $finalIdpel = trim((string) ($data['idpel'] ?? '')) !== ''
                ? trim((string) $data['idpel'])
                : (string) ($survey->idpel ?? '');

            $nidi = array_key_exists('nidi', $data) ? (bool) $data['nidi'] : (bool) ($survey->nidi ?? true);
            $slo = array_key_exists('slo', $data) ? (bool) $data['slo'] : (bool) ($survey->slo ?? true);

            $nextStatus = $isPaid ? 'Siap Apply WO' : 'Masuk Antrean AP2T';

            DB::table('surveys')->where('id', $surveyId)->update([
                'customer_name' => $effectiveName,
                'original_customer_name' => $nameDiffers ? $originalName : $survey->original_customer_name,
                'is_name_changed' => $nameDiffers || (bool) ($survey->is_name_changed ?? false),
                'idpel' => $finalIdpel,
                'daya_baru' => $effectiveDaya,
                'daya' => $effectiveDaya,
                'location' => $effectiveLocation,
                'address' => $effectiveLocation,
                'payment_status' => $paymentStatus,
                'payment_date' => $paymentDate,
                'nidi' => $nidi,
                'slo' => $slo,
                'status' => $nextStatus,
                'revisi_reason' => null,
                'updated_at' => now(),
            ]);

            $daftung = null;
            if ($isPaid) {
                $existing = Daftung::query()->where('survey_id', $surveyId)->lockForUpdate()->first();
                if ($existing !== null) {
                    $existing->fill([
                        'idpel' => $finalIdpel,
                        'customer_name' => $effectiveName,
                        'nidi' => $nidi,
                        'slo' => $slo,
                        'daya' => $effectiveDaya,
                        'tarif' => $survey->tarif_baru ?? $survey->tarif,
                        'ulp' => $survey->ulp,
                        'location' => $effectiveLocation,
                    ]);
                    $existing->save();
                    $daftung = $existing;
                } else {
                    $year = now()->format('Y');
                    $count = Daftung::query()->lockForUpdate()->get(['id'])->count() + 1;
                    $daftungId = sprintf('DFT-%s-%04d', $year, $count);
                    while (Daftung::query()->where('id', $daftungId)->exists()) {
                        $count++;
                        $daftungId = sprintf('DFT-%s-%04d', $year, $count);
                    }

                    $daftung = Daftung::query()->create([
                        'id' => $daftungId,
                        'idpel' => $finalIdpel,
                        'customer_name' => $effectiveName,
                        'source' => 'Survey Lapangan',
                        'wo_issued' => 'Belum',
                        'nidi' => $nidi,
                        'slo' => $slo,
                        'status' => 'Siap Terbit WO',
                        'survey_id' => $surveyId,
                        'daya' => $effectiveDaya,
                        'tarif' => $survey->tarif_baru ?? $survey->tarif,
                        'ulp' => $survey->ulp,
                        'location' => $effectiveLocation,
                    ]);
                }
            }

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'Daftung',
                activity: "Verifikasi AP2T survey {$surveyId} ({$effectiveName}) — Status: {$paymentStatus}".($daftung !== null ? " -> {$daftung->id}" : ''),
                object: $daftung?->id ?? $surveyId,
                source: 'Potensi Daftung',
            );

            Log::channel('daftung')->info('AP2T verification saved', [
                'module' => 'Daftung',
                'action' => 'verify_ap2t',
                'survey_id' => $surveyId,
                'payment_status' => $paymentStatus,
                'daftung_id' => $daftung?->id,
                'user_id' => $actor->id,
            ]);

            return $daftung;
        });
    }
}

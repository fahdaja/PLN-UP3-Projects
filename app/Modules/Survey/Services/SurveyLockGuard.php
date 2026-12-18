<?php

declare(strict_types=1);

namespace App\Modules\Survey\Services;

use App\Modules\Survey\Models\Survey;
use App\Support\Enums\Role;
use Illuminate\Support\Facades\DB;

final class SurveyLockGuard
{
    /**
     * @return array{editable: bool, reason: string|null}
     */
    public function check(Survey $survey, Role $role): array
    {
        if ($role->isSuperAdmin()) {
            return ['editable' => true, 'reason' => null];
        }

        $relatedWoCount = DB::table('work_orders')->where('survey_id', $survey->id)->count();
        if ($relatedWoCount > 0) {
            return [
                'editable' => false,
                'reason' => 'Survey telah terbit Work Order resmi. Koreksi teknis hanya dapat dilakukan melalui revisi volume WO.',
            ];
        }

        if ($survey->status === 'Masuk Antrean AP2T') {
            return [
                'editable' => false,
                'reason' => 'Survey sedang dalam antrean verifikasi AP2T oleh Admin Daftung.',
            ];
        }

        if (in_array($survey->status, ['Terverifikasi', 'Siap Apply WO'], true)) {
            return [
                'editable' => false,
                'reason' => 'Survey telah diverifikasi Admin Daftung. Minta pengembalian ke status "Perlu Revisi" untuk mengubah.',
            ];
        }

        return ['editable' => true, 'reason' => null];
    }
}

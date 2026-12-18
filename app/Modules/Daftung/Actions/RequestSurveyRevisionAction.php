<?php

declare(strict_types=1);

namespace App\Modules\Daftung\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Daftung\Exceptions\DaftungException;
use App\Support\Enums\Role;
use Illuminate\Support\Facades\DB;

final class RequestSurveyRevisionAction
{
    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    public function execute(string $surveyId, string $reason, User $actor): void
    {
        $role = $actor->roleEnum();
        if (! in_array($role, [Role::SUPER_ADMIN, Role::ADMIN_DAFTUNG], true)) {
            throw DaftungException::verificationForbidden($actor->role);
        }

        $survey = DB::table('surveys')->where('id', $surveyId)->first();
        if ($survey === null) {
            throw DaftungException::surveyNotFound($surveyId);
        }

        $woCount = DB::table('work_orders')->where('survey_id', $surveyId)->count();
        if ($woCount > 0) {
            throw DaftungException::revisionBlockedByWorkOrder($surveyId);
        }

        DB::table('surveys')->where('id', $surveyId)->update([
            'status' => 'Perlu Revisi',
            'revisi_reason' => trim($reason),
            'revisi_requested_at' => now()->format('d M Y H:i'),
            'revisi_requested_by' => $actor->name,
            'updated_at' => now(),
        ]);

        $this->audit->record(
            user: $actor->name,
            role: $actor->role,
            module: 'Daftung',
            activity: "Mengembalikan survey {$surveyId} ke Perlu Revisi: {$reason}",
            object: $surveyId,
            source: 'Potensi Daftung',
        );
    }
}

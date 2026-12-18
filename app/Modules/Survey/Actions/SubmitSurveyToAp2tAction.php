<?php

declare(strict_types=1);

namespace App\Modules\Survey\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Survey\Exceptions\SurveyException;
use App\Modules\Survey\Models\Survey;
use App\Modules\Survey\Services\SurveyLockGuard;

final class SubmitSurveyToAp2tAction
{
    public function __construct(
        private readonly SurveyLockGuard $lockGuard,
        private readonly AuditRecorder $audit,
    ) {}

    public function execute(string $surveyId, User $actor): Survey
    {
        $survey = Survey::query()->find($surveyId);
        if ($survey === null) {
            throw SurveyException::notFound($surveyId);
        }

        $lock = $this->lockGuard->check($survey, $actor->roleEnum());
        if (! $lock['editable']) {
            throw SurveyException::locked($surveyId, (string) $lock['reason']);
        }

        $survey->status = 'Masuk Antrean AP2T';
        $survey->revisi_reason = null;
        $survey->save();

        $this->audit->record(
            user: $actor->name,
            role: $actor->role,
            module: 'Survey',
            activity: "Mengajukan survey {$survey->customer_name} ke antrean verifikasi AP2T",
            object: $survey->id,
            source: 'Survey',
        );

        return $survey;
    }
}

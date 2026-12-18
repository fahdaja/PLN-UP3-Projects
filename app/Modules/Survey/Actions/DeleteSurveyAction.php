<?php

declare(strict_types=1);

namespace App\Modules\Survey\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Survey\Exceptions\SurveyException;
use App\Modules\Survey\Models\Survey;
use App\Modules\Survey\Services\SurveyLockGuard;

final class DeleteSurveyAction
{
    public function __construct(
        private readonly SurveyLockGuard $lockGuard,
        private readonly AuditRecorder $audit,
    ) {}

    public function execute(string $surveyId, User $actor): void
    {
        $survey = Survey::query()->find($surveyId);
        if ($survey === null) {
            throw SurveyException::notFound($surveyId);
        }

        $lock = $this->lockGuard->check($survey, $actor->roleEnum());
        if (! $lock['editable']) {
            throw SurveyException::locked($surveyId, (string) $lock['reason']);
        }

        $name = $survey->customer_name;
        $survey->delete();

        $this->audit->record(
            user: $actor->name,
            role: $actor->role,
            module: 'Survey',
            activity: "Menghapus draf survey {$name}",
            object: $surveyId,
            source: 'Survey',
        );
    }
}

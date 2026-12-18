<?php

declare(strict_types=1);

namespace App\Modules\Survey\Actions;

use App\Modules\Auth\Models\User;
use App\Modules\Survey\Exceptions\SurveyException;
use App\Modules\Survey\Models\Survey;
use App\Modules\Survey\Models\SurveyPole;
use App\Modules\Survey\Services\SurveyLockGuard;

final class AddSurveyPoleAction
{
    public function __construct(
        private readonly SurveyLockGuard $lockGuard,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function execute(string $surveyId, array $data, User $actor): SurveyPole
    {
        $survey = Survey::query()->find($surveyId);
        if ($survey === null) {
            throw SurveyException::notFound($surveyId);
        }

        $lock = $this->lockGuard->check($survey, $actor->roleEnum());
        if (! $lock['editable']) {
            throw SurveyException::locked($surveyId, (string) $lock['reason']);
        }

        $idx = $survey->poles()->count();
        $network = strtoupper((string) ($data['network_type'] ?? 'JTM'));
        $prefix = $network === 'JTR' ? 'TR' : 'TM';
        $poleId = "{$prefix}-".($idx + 1);
        while (SurveyPole::query()->where('survey_id', $surveyId)->where('id', $poleId)->exists()) {
            $idx++;
            $poleId = "{$prefix}-".($idx + 1);
        }

        return SurveyPole::query()->create([
            'survey_id' => $surveyId,
            'id' => $poleId,
            'idx' => $idx,
            'name' => (string) ($data['name'] ?? "Tiang {$poleId}"),
            'std' => (string) ($data['std'] ?? ($network === 'JTR' ? 'TR - 1B' : 'TM - 1B')),
            'network_type' => $network,
            'pole_type' => (string) ($data['pole_type'] ?? ($network === 'JTR' ? '9/200' : '12/200')),
            'conductor_length' => (float) ($data['conductor_length'] ?? 40),
            'qty' => (int) ($data['qty'] ?? 1),
            'lat' => isset($data['lat']) ? (float) $data['lat'] : null,
            'lng' => isset($data['lng']) ? (float) $data['lng'] : null,
            'coord_str' => isset($data['lat'], $data['lng'])
                ? sprintf('%.5f, %.5f', (float) $data['lat'], (float) $data['lng'])
                : '',
            'note' => (string) ($data['note'] ?? ''),
        ]);
    }
}

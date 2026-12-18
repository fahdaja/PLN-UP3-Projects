<?php

declare(strict_types=1);

namespace App\Modules\Survey\Exceptions;

use App\Support\Exceptions\ModuleException;

final class SurveyException extends ModuleException
{
    public static function locked(string $surveyId, string $reason): self
    {
        return new self(
            module: 'Survey',
            errorCode: 'SRV-001',
            message: $reason,
            statusCode: 422,
            context: ['survey_id' => $surveyId],
        );
    }

    public static function notFound(string $surveyId): self
    {
        return new self(
            module: 'Survey',
            errorCode: 'SRV-002',
            message: "Survey {$surveyId} tidak ditemukan.",
            statusCode: 404,
            context: ['survey_id' => $surveyId],
        );
    }

    public static function invalidTransition(string $surveyId, string $from, string $to): self
    {
        return new self(
            module: 'Survey',
            errorCode: 'SRV-003',
            message: "Survey {$surveyId} tidak dapat berpindah dari status '{$from}' ke '{$to}'.",
            statusCode: 422,
            context: ['survey_id' => $surveyId, 'from' => $from, 'to' => $to],
        );
    }
}

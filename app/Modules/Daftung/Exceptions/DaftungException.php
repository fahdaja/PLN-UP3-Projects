<?php

declare(strict_types=1);

namespace App\Modules\Daftung\Exceptions;

use App\Support\Exceptions\ModuleException;

final class DaftungException extends ModuleException
{
    public static function surveyNotFound(string $surveyId): self
    {
        return new self(
            module: 'Daftung',
            errorCode: 'DFT-001',
            message: "Survey {$surveyId} tidak ditemukan.",
            statusCode: 404,
            context: ['survey_id' => $surveyId],
        );
    }

    public static function revisionBlockedByWorkOrder(string $surveyId): self
    {
        return new self(
            module: 'Daftung',
            errorCode: 'DFT-002',
            message: "Survey {$surveyId} tidak dapat dikembalikan ke Perlu Revisi karena sudah memiliki Work Order.",
            statusCode: 422,
            context: ['survey_id' => $surveyId],
        );
    }

    public static function verificationForbidden(string $role): self
    {
        return new self(
            module: 'Daftung',
            errorCode: 'DFT-003',
            message: "Role {$role} tidak memiliki wewenang verifikasi AP2T / revisi survey (khusus Admin Daftung & Super Admin).",
            statusCode: 403,
            context: ['role' => $role],
        );
    }

    public static function deleteBlockedByWorkOrder(string $daftungId, int $woCount): self
    {
        return new self(
            module: 'Daftung',
            errorCode: 'DFT-004',
            message: "Daftung {$daftungId} tidak dapat dihapus karena masih tertaut pada {$woCount} Work Order.",
            statusCode: 422,
            context: ['daftung_id' => $daftungId, 'wo_count' => $woCount],
        );
    }
}

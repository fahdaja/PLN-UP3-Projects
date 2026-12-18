<?php

declare(strict_types=1);

namespace App\Modules\Supervision\Exceptions;

use App\Support\Exceptions\ModuleException;

final class SupervisionException extends ModuleException
{
    public static function closeoutLockedBySweeping(string $woId): self
    {
        return new self(
            module: 'Supervision',
            errorCode: 'SPV-001',
            message: "Closeout WO {$woId} tidak dapat dibuka kembali karena Sweeping sudah DISETUJUI_GUDANG.",
            statusCode: 422,
            context: ['wo_id' => $woId],
        );
    }
}

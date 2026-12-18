<?php

declare(strict_types=1);

namespace App\Modules\Vendor\Exceptions;

use App\Support\Exceptions\ModuleException;

final class VendorException extends ModuleException
{
    public static function progressLocked(string $woId): self
    {
        return new self(
            module: 'Vendor',
            errorCode: 'VND-001',
            message: "Progres jasa untuk WO {$woId} sudah dikunci (Closeout) oleh Pengawas.",
            statusCode: 422,
            context: ['wo_id' => $woId],
        );
    }
}

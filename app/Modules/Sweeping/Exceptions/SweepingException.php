<?php

declare(strict_types=1);

namespace App\Modules\Sweeping\Exceptions;

use App\Support\Exceptions\ModuleException;

final class SweepingException extends ModuleException
{
    public static function invalidTransition(string $id, string $from, string $to): self
    {
        return new self(
            module: 'Sweeping',
            errorCode: 'SWP-001',
            message: "Dokumen Sweeping {$id} tidak dapat berpindah dari {$from} ke {$to}.",
            statusCode: 422,
            context: ['sweeping_id' => $id, 'from' => $from, 'to' => $to],
        );
    }

    public static function missingGiNumber(string $id, string $woNumber): self
    {
        return new self(
            module: 'Sweeping',
            errorCode: 'SWP-002',
            message: "Pengesahan final Gudang diblokir: Nomor GI TUG-9 pada WO {$woNumber} masih kosong.",
            statusCode: 422,
            context: ['sweeping_id' => $id, 'wo_number' => $woNumber],
        );
    }

    public static function vendorMismatch(): self
    {
        return new self(
            module: 'Sweeping',
            errorCode: 'SWP-003',
            message: 'Penggabungan Multi-WO Sweeping hanya diperbolehkan untuk WO dari vendor yang sama.',
            statusCode: 422,
        );
    }
}

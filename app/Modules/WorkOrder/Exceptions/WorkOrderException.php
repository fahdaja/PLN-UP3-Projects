<?php

declare(strict_types=1);

namespace App\Modules\WorkOrder\Exceptions;

use App\Support\Exceptions\ModuleException;

final class WorkOrderException extends ModuleException
{
    public static function invalidTransition(string $woId, string $from, string $to): self
    {
        return new self(
            module: 'WorkOrder',
            errorCode: 'WO-001',
            message: "Work Order {$woId} tidak dapat berpindah dari {$from} ke {$to}.",
            statusCode: 422,
            context: ['wo_id' => $woId, 'from' => $from, 'to' => $to],
        );
    }

    public static function signatureRequired(string $woId): self
    {
        return new self(
            module: 'WorkOrder',
            errorCode: 'WO-002',
            message: 'Tanda tangan digital Asman Konstruksi wajib diisi sebelum menyetujui WO.',
            statusCode: 422,
            context: ['wo_id' => $woId],
        );
    }

    public static function contractUnavailable(string $contractId): self
    {
        return new self(
            module: 'WorkOrder',
            errorCode: 'WO-003',
            message: "Kontrak KHS {$contractId} tidak aktif atau tidak ditemukan.",
            statusCode: 422,
            context: ['contract_id' => $contractId],
        );
    }

    public static function volumeLocked(string $woId): self
    {
        return new self(
            module: 'WorkOrder',
            errorCode: 'WO-004',
            message: "Volume rencana WO {$woId} terkunci karena sudah disetujui Asman.",
            statusCode: 422,
            context: ['wo_id' => $woId],
        );
    }

    public static function deleteForbidden(): self
    {
        return new self(
            module: 'WorkOrder',
            errorCode: 'WO-005',
            message: 'Hanya Super Admin yang memiliki wewenang override untuk menghapus Work Order.',
            statusCode: 403,
        );
    }
}

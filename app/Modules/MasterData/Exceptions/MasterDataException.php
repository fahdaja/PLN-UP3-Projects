<?php

declare(strict_types=1);

namespace App\Modules\MasterData\Exceptions;

use App\Support\Exceptions\ModuleException;

final class MasterDataException extends ModuleException
{
    public static function contractInUse(string $contractId, int $activeWoCount): self
    {
        return new self(
            module: 'MasterData',
            errorCode: 'MST-001',
            message: "Kontrak {$contractId} tidak dapat dihapus karena masih tertaut pada {$activeWoCount} Work Order aktif.",
            statusCode: 422,
            context: ['contract_id' => $contractId, 'active_wo_count' => $activeWoCount],
        );
    }

    public static function entityNotFound(string $entity, string $id): self
    {
        return new self(
            module: 'MasterData',
            errorCode: 'MST-002',
            message: "Data {$entity} dengan ID {$id} tidak ditemukan.",
            statusCode: 404,
            context: ['entity' => $entity, 'id' => $id],
        );
    }
}

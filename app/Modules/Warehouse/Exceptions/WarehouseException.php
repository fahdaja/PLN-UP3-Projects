<?php

declare(strict_types=1);

namespace App\Modules\Warehouse\Exceptions;

use App\Support\Exceptions\ModuleException;

final class WarehouseException extends ModuleException
{
    public static function insufficientStock(string $code, float $requested, float $available): self
    {
        return new self(
            module: 'Warehouse',
            errorCode: 'WH-STK-001',
            message: "Stok material {$code} tidak mencukupi (diminta: {$requested}, tersedia: {$available}).",
            statusCode: 422,
            context: ['code' => $code, 'requested' => $requested, 'available' => $available],
        );
    }

    public static function duplicateGiNumber(string $giNumber, string $otherWo): self
    {
        return new self(
            module: 'Warehouse',
            errorCode: 'WH-GI-001',
            message: "Nomor GI '{$giNumber}' sudah digunakan pada transaksi/WO lain ({$otherWo}).",
            statusCode: 422,
            context: ['gi_number' => $giNumber, 'other_wo' => $otherWo],
        );
    }

    public static function giLockedBySweeping(string $woId): self
    {
        return new self(
            module: 'Warehouse',
            errorCode: 'WH-GI-002',
            message: "Nomor GI untuk WO {$woId} terkunci permanen karena Sweeping sudah DISETUJUI_GUDANG (hanya Super Admin dapat override).",
            statusCode: 422,
            context: ['wo_id' => $woId],
        );
    }

    public static function invalidReturnQuantity(float $accepted, float $reported): self
    {
        return new self(
            module: 'Warehouse',
            errorCode: 'WH-RET-001',
            message: "Jumlah retur diterima ({$accepted}) tidak boleh melebihi jumlah retur dilaporkan ({$reported}).",
            statusCode: 422,
        );
    }
}

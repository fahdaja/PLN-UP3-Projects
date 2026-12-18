<?php

declare(strict_types=1);

namespace App\Modules\Warehouse\Contracts;

interface StockMutator
{
    public function allocate(string $code, float $qty): void;

    public function releaseAllocation(string $code, float $qty): void;

    public function deductOnPickup(string $code, float $qty): void;

    public function addReturnedPhysical(string $code, float $acceptedQty): void;
}

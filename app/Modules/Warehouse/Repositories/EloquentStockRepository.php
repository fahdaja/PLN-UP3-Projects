<?php

declare(strict_types=1);

namespace App\Modules\Warehouse\Repositories;

use App\Modules\Warehouse\Contracts\StockMutator;
use App\Modules\Warehouse\Models\Stock;

final class EloquentStockRepository implements StockMutator
{
    public function allocate(string $code, float $qty): void
    {
        $stock = Stock::query()->where('code', $code)->lockForUpdate()->first();
        if ($stock === null) {
            return;
        }
        $stock->allocate($qty);
        $stock->save();
    }

    public function releaseAllocation(string $code, float $qty): void
    {
        $stock = Stock::query()->where('code', $code)->lockForUpdate()->first();
        if ($stock === null) {
            return;
        }
        $stock->releaseAllocation($qty);
        $stock->save();
    }

    public function deductOnPickup(string $code, float $qty): void
    {
        $stock = Stock::query()->where('code', $code)->lockForUpdate()->first();
        if ($stock === null) {
            return;
        }
        $stock->deductPhysicalOnPickup($qty);
        $stock->save();
    }

    public function addReturnedPhysical(string $code, float $acceptedQty): void
    {
        $stock = Stock::query()->where('code', $code)->lockForUpdate()->first();
        if ($stock === null) {
            return;
        }
        $stock->acceptReturn($acceptedQty);
        $stock->save();
    }
}

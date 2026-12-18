<?php

declare(strict_types=1);

namespace App\Modules\Warehouse\Providers;

use App\Modules\Warehouse\Contracts\StockMutator;
use App\Modules\Warehouse\Repositories\EloquentStockRepository;
use App\Support\Providers\ModuleServiceProvider;

final class WarehouseModuleServiceProvider extends ModuleServiceProvider
{
    protected function moduleName(): string
    {
        return 'Warehouse';
    }

    protected function routeFile(): string
    {
        return __DIR__.'/../routes.php';
    }

    protected function registerBindings(): void
    {
        $this->app->bind(StockMutator::class, EloquentStockRepository::class);
    }
}

<?php

declare(strict_types=1);

namespace App\Modules\WorkOrder\Providers;

use App\Modules\WorkOrder\Contracts\WorkOrderNumberGenerator;
use App\Modules\WorkOrder\Services\EloquentWorkOrderNumberGenerator;
use App\Support\Providers\ModuleServiceProvider;

final class WorkOrderModuleServiceProvider extends ModuleServiceProvider
{
    protected function moduleName(): string
    {
        return 'WorkOrder';
    }

    protected function routeFile(): string
    {
        return __DIR__.'/../routes.php';
    }

    protected function registerBindings(): void
    {
        $this->app->bind(WorkOrderNumberGenerator::class, EloquentWorkOrderNumberGenerator::class);
    }
}

<?php

declare(strict_types=1);

namespace App\Modules\Dashboard\Providers;

use App\Modules\Dashboard\Contracts\DashboardMetricsReader;
use App\Modules\Dashboard\Repositories\EloquentDashboardMetricsRepository;
use App\Support\Providers\ModuleServiceProvider;

final class DashboardModuleServiceProvider extends ModuleServiceProvider
{
    protected function moduleName(): string
    {
        return 'Dashboard';
    }

    protected function routeFile(): string
    {
        return __DIR__.'/../routes.php';
    }

    protected function registerBindings(): void
    {
        $this->app->bind(DashboardMetricsReader::class, EloquentDashboardMetricsRepository::class);
    }
}

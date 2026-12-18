<?php

declare(strict_types=1);

namespace App\Modules\Sweeping\Providers;

use App\Support\Providers\ModuleServiceProvider;

final class SweepingModuleServiceProvider extends ModuleServiceProvider
{
    protected function moduleName(): string
    {
        return 'Sweeping';
    }

    protected function routeFile(): string
    {
        return __DIR__.'/../routes.php';
    }
}

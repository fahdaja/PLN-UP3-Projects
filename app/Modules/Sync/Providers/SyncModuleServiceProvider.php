<?php

declare(strict_types=1);

namespace App\Modules\Sync\Providers;

use App\Support\Providers\ModuleServiceProvider;

final class SyncModuleServiceProvider extends ModuleServiceProvider
{
    protected function moduleName(): string
    {
        return 'Sync';
    }

    protected function routeFile(): string
    {
        return __DIR__.'/../routes.php';
    }
}

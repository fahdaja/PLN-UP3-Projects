<?php

declare(strict_types=1);

namespace App\Modules\Supervision\Providers;

use App\Support\Providers\ModuleServiceProvider;

final class SupervisionModuleServiceProvider extends ModuleServiceProvider
{
    protected function moduleName(): string
    {
        return 'Supervision';
    }

    protected function routeFile(): string
    {
        return __DIR__.'/../routes.php';
    }
}

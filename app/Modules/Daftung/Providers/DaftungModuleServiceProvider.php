<?php

declare(strict_types=1);

namespace App\Modules\Daftung\Providers;

use App\Support\Providers\ModuleServiceProvider;

final class DaftungModuleServiceProvider extends ModuleServiceProvider
{
    protected function moduleName(): string
    {
        return 'Daftung';
    }

    protected function routeFile(): string
    {
        return __DIR__.'/../routes.php';
    }
}

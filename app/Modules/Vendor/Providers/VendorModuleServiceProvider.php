<?php

declare(strict_types=1);

namespace App\Modules\Vendor\Providers;

use App\Support\Providers\ModuleServiceProvider;

final class VendorModuleServiceProvider extends ModuleServiceProvider
{
    protected function moduleName(): string
    {
        return 'Vendor';
    }

    protected function routeFile(): string
    {
        return __DIR__.'/../routes.php';
    }
}

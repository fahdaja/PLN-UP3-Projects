<?php

declare(strict_types=1);

namespace App\Modules\Reservation\Providers;

use App\Support\Providers\ModuleServiceProvider;

final class ReservationModuleServiceProvider extends ModuleServiceProvider
{
    protected function moduleName(): string
    {
        return 'Reservation';
    }

    protected function routeFile(): string
    {
        return __DIR__.'/../routes.php';
    }
}

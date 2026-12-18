<?php

declare(strict_types=1);

namespace App\Modules\Auth\Providers;

use App\Modules\Auth\Contracts\UserReader;
use App\Modules\Auth\Repositories\EloquentUserRepository;
use App\Support\Providers\ModuleServiceProvider;

final class AuthModuleServiceProvider extends ModuleServiceProvider
{
    protected function moduleName(): string
    {
        return 'Auth';
    }

    protected function routeFile(): string
    {
        return __DIR__.'/../routes.php';
    }

    protected function registerBindings(): void
    {
        $this->app->bind(UserReader::class, EloquentUserRepository::class);
    }
}

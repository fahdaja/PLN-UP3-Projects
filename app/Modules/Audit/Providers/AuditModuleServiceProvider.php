<?php

declare(strict_types=1);

namespace App\Modules\Audit\Providers;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Audit\Repositories\EloquentAuditRepository;
use App\Support\Providers\ModuleServiceProvider;

final class AuditModuleServiceProvider extends ModuleServiceProvider
{
    protected function moduleName(): string
    {
        return 'Audit';
    }

    protected function routeFile(): string
    {
        return __DIR__.'/../routes.php';
    }

    protected function registerBindings(): void
    {
        $this->app->bind(AuditRecorder::class, EloquentAuditRepository::class);
    }
}

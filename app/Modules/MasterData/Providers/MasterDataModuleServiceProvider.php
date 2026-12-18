<?php

declare(strict_types=1);

namespace App\Modules\MasterData\Providers;

use App\Modules\MasterData\Contracts\MasterDataReader;
use App\Modules\MasterData\Contracts\MasterDataWriter;
use App\Modules\MasterData\Repositories\EloquentMasterDataRepository;
use App\Support\Providers\ModuleServiceProvider;

final class MasterDataModuleServiceProvider extends ModuleServiceProvider
{
    protected function moduleName(): string
    {
        return 'MasterData';
    }

    protected function routeFile(): string
    {
        return __DIR__.'/../routes.php';
    }

    protected function registerBindings(): void
    {
        $this->app->bind(MasterDataReader::class, EloquentMasterDataRepository::class);
        $this->app->bind(MasterDataWriter::class, EloquentMasterDataRepository::class);
    }
}

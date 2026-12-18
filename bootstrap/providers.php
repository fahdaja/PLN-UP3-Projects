<?php

declare(strict_types=1);

use App\Modules\Audit\Providers\AuditModuleServiceProvider;
use App\Modules\Auth\Providers\AuthModuleServiceProvider;
use App\Modules\Daftung\Providers\DaftungModuleServiceProvider;
use App\Modules\Dashboard\Providers\DashboardModuleServiceProvider;
use App\Modules\MasterData\Providers\MasterDataModuleServiceProvider;
use App\Modules\Reservation\Providers\ReservationModuleServiceProvider;
use App\Modules\Supervision\Providers\SupervisionModuleServiceProvider;
use App\Modules\Survey\Providers\SurveyModuleServiceProvider;
use App\Modules\Sweeping\Providers\SweepingModuleServiceProvider;
use App\Modules\Sync\Providers\SyncModuleServiceProvider;
use App\Modules\Vendor\Providers\VendorModuleServiceProvider;
use App\Modules\Warehouse\Providers\WarehouseModuleServiceProvider;
use App\Modules\WorkOrder\Providers\WorkOrderModuleServiceProvider;
use App\Providers\AppServiceProvider;

return [
    AppServiceProvider::class,
    AuditModuleServiceProvider::class,
    AuthModuleServiceProvider::class,
    DashboardModuleServiceProvider::class,
    MasterDataModuleServiceProvider::class,
    SurveyModuleServiceProvider::class,
    DaftungModuleServiceProvider::class,
    WorkOrderModuleServiceProvider::class,
    WarehouseModuleServiceProvider::class,
    ReservationModuleServiceProvider::class,
    VendorModuleServiceProvider::class,
    SupervisionModuleServiceProvider::class,
    SweepingModuleServiceProvider::class,
    SyncModuleServiceProvider::class,
];

<?php

declare(strict_types=1);

namespace App\Modules\Dashboard\Contracts;

use App\Modules\Auth\DTO\AuthenticatedUserDto;
use App\Modules\Dashboard\DTO\DashboardSummaryDto;

interface DashboardMetricsReader
{
    public function summarizeForUser(AuthenticatedUserDto $user): DashboardSummaryDto;
}

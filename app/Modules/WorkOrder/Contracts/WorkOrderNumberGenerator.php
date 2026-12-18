<?php

declare(strict_types=1);

namespace App\Modules\WorkOrder\Contracts;

interface WorkOrderNumberGenerator
{
    /**
     * @return array{id: string, no_work_order: string}
     */
    public function nextForCategory(string $category): array;
}

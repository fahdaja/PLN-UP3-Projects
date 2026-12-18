<?php

declare(strict_types=1);

namespace App\Modules\WorkOrder\Services;

use App\Modules\WorkOrder\Contracts\WorkOrderNumberGenerator;
use App\Modules\WorkOrder\Models\WorkOrder;

final class EloquentWorkOrderNumberGenerator implements WorkOrderNumberGenerator
{
    public function nextForCategory(string $category): array
    {
        $code = match ($category) {
            'Paket 1' => 'P1',
            'Paket 2' => 'P2',
            default => 'TB',
        };

        $year = now()->format('Y');
        $seq = WorkOrder::query()->lockForUpdate()->get(['id'])->count() + 1;

        while (true) {
            $id = sprintf('WO-%s-%s-%04d', $code, $year, $seq);
            $noWorkOrder = sprintf('%04d.WO-%s/UP3-BTS/%s', $seq, $code, $year);

            $exists = WorkOrder::query()
                ->where('id', $id)
                ->orWhere('no_work_order', $noWorkOrder)
                ->exists();

            if (! $exists) {
                return ['id' => $id, 'no_work_order' => $noWorkOrder];
            }

            $seq++;
        }
    }
}

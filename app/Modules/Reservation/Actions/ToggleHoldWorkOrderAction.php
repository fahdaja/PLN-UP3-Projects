<?php

declare(strict_types=1);

namespace App\Modules\Reservation\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Warehouse\Contracts\StockMutator;
use Illuminate\Support\Facades\DB;

final class ToggleHoldWorkOrderAction
{
    public function __construct(
        private readonly StockMutator $stockMutator,
        private readonly AuditRecorder $audit,
    ) {}

    public function execute(string $woId, bool $hold, ?string $reason, User $actor): void
    {
        DB::transaction(function () use ($woId, $hold, $reason, $actor): void {
            $wo = DB::table('work_orders')->where('id', $woId)->lockForUpdate()->first();
            if ($wo === null) {
                abort(404);
            }

            $materials = DB::table('wo_materials')->where('wo_id', $woId)->lockForUpdate()->get();
            foreach ($materials as $mat) {
                $sapQty = (float) ($mat->qty_reserved_sap ?? 0);
                if ($sapQty <= 0 || empty($mat->kode)) {
                    continue;
                }
                if ($hold) {
                    $this->stockMutator->releaseAllocation((string) $mat->kode, $sapQty);
                } else {
                    $this->stockMutator->allocate((string) $mat->kode, $sapQty);
                }
            }

            DB::table('work_orders')->where('id', $woId)->update([
                'is_hold' => $hold,
                'hold_reason' => $hold ? $reason : null,
                'reservation_status' => $hold ? 'Hold' : 'Terreservasi',
                'updated_at' => now(),
            ]);

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'Reservation',
                activity: ($hold ? 'HOLD reservasi' : 'UNHOLD reservasi')." untuk WO {$wo->no_work_order}",
                object: $woId,
                source: 'Reservasi Material',
            );
        });
    }
}

<?php

declare(strict_types=1);

namespace App\Modules\WorkOrder\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\WorkOrder\Models\WorkOrder;
use Illuminate\Support\Facades\DB;

final class ReassignSupervisorAction
{
    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    public function execute(
        string $woId,
        string $slot,
        string $newSupervisor,
        string $reason,
        User $actor,
    ): WorkOrder {
        return DB::transaction(function () use ($woId, $slot, $newSupervisor, $reason, $actor): WorkOrder {
            $wo = WorkOrder::query()->where('id', $woId)->lockForUpdate()->firstOrFail();

            $isSlot2 = $slot === 'Pengawas 2';
            $previous = $isSlot2 ? (string) ($wo->supervisor2 ?? '-') : (string) ($wo->supervisor1 ?? $wo->supervisor);

            if ($isSlot2) {
                $wo->supervisor2 = trim($newSupervisor);
            } else {
                $wo->supervisor1 = trim($newSupervisor);
                $wo->supervisor = trim($newSupervisor);
            }

            $history = is_array($wo->supervisor_history) ? $wo->supervisor_history : [];
            $history[] = [
                'slot' => $slot,
                'from' => $previous,
                'to' => trim($newSupervisor),
                'reason' => trim($reason),
                'by' => $actor->name,
                'at' => now()->format('d M Y H:i'),
            ];
            $wo->supervisor_history = $history;
            $wo->save();

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'WorkOrder',
                activity: "Mengganti {$slot} pada WO {$wo->no_work_order}: {$previous} -> {$newSupervisor} ({$reason})",
                object: $wo->id,
                source: 'Work Order',
            );

            return $wo;
        });
    }
}

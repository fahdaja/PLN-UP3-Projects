<?php

declare(strict_types=1);

namespace App\Modules\WorkOrder\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\WorkOrder\Enums\WorkOrderApprovalStatus;
use App\Modules\WorkOrder\Exceptions\WorkOrderException;
use App\Modules\WorkOrder\Models\WorkOrder;
use Illuminate\Support\Facades\DB;

final class RejectWorkOrderAction
{
    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    public function execute(string $woId, string $reason, User $actor): WorkOrder
    {
        return DB::transaction(function () use ($woId, $reason, $actor): WorkOrder {
            $wo = WorkOrder::query()->where('id', $woId)->lockForUpdate()->firstOrFail();
            $current = WorkOrderApprovalStatus::tryFrom((string) $wo->approval_status) ?? WorkOrderApprovalStatus::PENDING;

            if (! $current->canTransitionTo(WorkOrderApprovalStatus::REJECTED)) {
                throw WorkOrderException::invalidTransition($woId, $current->value, WorkOrderApprovalStatus::REJECTED->value);
            }

            $wo->approval_status = WorkOrderApprovalStatus::REJECTED->value;
            $wo->status = 'Dikembalikan Asman';
            $wo->rejection_reason = trim($reason);
            $wo->save();

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'WorkOrder',
                activity: "Mengembalikan WO {$wo->no_work_order} untuk revisi: {$reason}",
                object: $wo->id,
                source: 'Persetujuan WO',
            );

            return $wo;
        });
    }
}

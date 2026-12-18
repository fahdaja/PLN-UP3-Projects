<?php

declare(strict_types=1);

namespace App\Modules\WorkOrder\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\WorkOrder\Enums\WorkOrderApprovalStatus;
use App\Modules\WorkOrder\Exceptions\WorkOrderException;
use App\Modules\WorkOrder\Models\WorkOrder;
use Illuminate\Support\Facades\DB;

final class ResubmitWorkOrderAction
{
    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    public function execute(string $woId, User $actor): WorkOrder
    {
        return DB::transaction(function () use ($woId, $actor): WorkOrder {
            $wo = WorkOrder::query()->where('id', $woId)->lockForUpdate()->firstOrFail();
            $current = WorkOrderApprovalStatus::tryFrom((string) $wo->approval_status) ?? WorkOrderApprovalStatus::PENDING;

            if (! $current->canTransitionTo(WorkOrderApprovalStatus::PENDING)) {
                throw WorkOrderException::invalidTransition($woId, $current->value, WorkOrderApprovalStatus::PENDING->value);
            }

            $wo->approval_status = WorkOrderApprovalStatus::PENDING->value;
            $wo->status = 'Menunggu Persetujuan';
            $wo->submitted_to_asman_at = now()->format('d M Y H:i');
            $wo->rejection_reason = null;
            $wo->save();

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'WorkOrder',
                activity: "Mengajukan ulang WO {$wo->no_work_order} ke Asman Konstruksi setelah revisi",
                object: $wo->id,
                source: 'Work Order',
            );

            return $wo;
        });
    }
}

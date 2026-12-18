<?php

declare(strict_types=1);

namespace App\Modules\WorkOrder\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\WorkOrder\Enums\WorkOrderApprovalStatus;
use App\Modules\WorkOrder\Exceptions\WorkOrderException;
use App\Modules\WorkOrder\Models\WorkOrder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

final class ApproveWorkOrderAction
{
    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    public function execute(string $woId, string $signatureDataUrl, ?string $notes, User $actor): WorkOrder
    {
        if (trim($signatureDataUrl) === '') {
            throw WorkOrderException::signatureRequired($woId);
        }

        return DB::transaction(function () use ($woId, $signatureDataUrl, $notes, $actor): WorkOrder {
            $wo = WorkOrder::query()->where('id', $woId)->lockForUpdate()->firstOrFail();
            $current = WorkOrderApprovalStatus::tryFrom((string) $wo->approval_status) ?? WorkOrderApprovalStatus::PENDING;

            if (! $current->canTransitionTo(WorkOrderApprovalStatus::APPROVED)) {
                throw WorkOrderException::invalidTransition($woId, $current->value, WorkOrderApprovalStatus::APPROVED->value);
            }

            $wo->approval_status = WorkOrderApprovalStatus::APPROVED->value;
            $wo->status = 'Konstruksi';
            $wo->approved_at = now()->format('d M Y H:i');
            $wo->approver_name = $actor->name;
            $wo->approver_role = $actor->role;
            $wo->approver_signature = $signatureDataUrl;
            $wo->rejection_reason = null;
            if ($notes !== null && trim($notes) !== '') {
                $wo->catatan = trim($notes);
            }
            $wo->save();

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'WorkOrder',
                activity: "Menyetujui WO {$wo->no_work_order} dengan tanda tangan digital Asman Konstruksi",
                object: $wo->id,
                source: 'Persetujuan WO',
            );

            Log::channel('workorder')->info('Work order approved', [
                'module' => 'WorkOrder',
                'action' => 'approve_wo',
                'wo_id' => $wo->id,
                'user_id' => $actor->id,
            ]);

            return $wo;
        });
    }
}

<?php

declare(strict_types=1);

namespace App\Modules\WorkOrder\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\WorkOrder\Enums\WorkOrderApprovalStatus;
use App\Modules\WorkOrder\Exceptions\WorkOrderException;
use App\Modules\WorkOrder\Models\WoJasa;
use App\Modules\WorkOrder\Models\WoMaterial;
use App\Modules\WorkOrder\Models\WorkOrder;
use Illuminate\Support\Facades\DB;

final class UpdateWoVolumeAction
{
    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    /**
     * @param  list<array{idx: int, qty_reksis: float}>  $materials
     * @param  list<array{idx: int, qty_target: float}>  $jasaItems
     */
    public function execute(string $woId, array $materials, array $jasaItems, User $actor): void
    {
        DB::transaction(function () use ($woId, $materials, $jasaItems, $actor): void {
            $wo = WorkOrder::query()->where('id', $woId)->lockForUpdate()->firstOrFail();
            if ($wo->approval_status === WorkOrderApprovalStatus::APPROVED->value && ! $actor->roleEnum()->isSuperAdmin()) {
                throw WorkOrderException::volumeLocked($woId);
            }

            foreach ($materials as $mat) {
                WoMaterial::query()
                    ->where('wo_id', $woId)
                    ->where('idx', (int) $mat['idx'])
                    ->update(['qty_reksis' => (float) $mat['qty_reksis']]);
            }

            foreach ($jasaItems as $jasa) {
                WoJasa::query()
                    ->where('wo_id', $woId)
                    ->where('idx', (int) $jasa['idx'])
                    ->update(['qty_target' => (float) $jasa['qty_target']]);
            }

            $wo->volume_edited_at = now()->format('d M Y H:i');
            $wo->volume_edited_by = $actor->name;
            $wo->save();

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'WorkOrder',
                activity: "Merevisi volume rencana RAB pada WO {$wo->no_work_order}",
                object: $wo->id,
                source: 'Work Order',
            );
        });
    }
}

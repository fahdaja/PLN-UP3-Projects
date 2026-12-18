<?php

declare(strict_types=1);

namespace App\Modules\Warehouse\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Warehouse\Exceptions\WarehouseException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

final class RecordGoodIssueAction
{
    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    public function execute(string $pickupId, string $giNumber, ?string $notes, User $actor): void
    {
        $cleanGi = trim($giNumber);

        DB::transaction(function () use ($pickupId, $cleanGi, $notes, $actor): void {
            $pickup = DB::table('vendor_pickup_transactions')->where('id', $pickupId)->lockForUpdate()->first();
            if ($pickup === null) {
                abort(404, 'Transaksi Surat Jalan tidak ditemukan.');
            }

            $woId = (string) $pickup->wo_id;

            // Check GI Final Lock if bound to DISETUJUI_GUDANG Sweeping
            if (! $actor->roleEnum()->isSuperAdmin() && $this->isWoLockedByApprovedSweeping($woId)) {
                throw WarehouseException::giLockedBySweeping($woId);
            }

            // Duplicate GI check across all pickups & WOs
            $dupPickup = DB::table('vendor_pickup_transactions')
                ->where('gi_number', $cleanGi)
                ->where('id', '!=', $pickupId)
                ->first();
            if ($dupPickup !== null) {
                throw WarehouseException::duplicateGiNumber($cleanGi, (string) $dupPickup->no_work_order);
            }

            DB::table('vendor_pickup_transactions')->where('id', $pickupId)->update([
                'gi_number' => $cleanGi,
                'notes' => $notes ?? $pickup->notes,
                'updated_at' => now(),
            ]);

            DB::table('work_orders')->where('id', $woId)->update([
                'gi_number' => $cleanGi,
                'gi_status' => 'Sistem',
                'gi_catatan' => $notes,
                'gi_input_date' => now()->format('d M Y H:i'),
                'gi_input_by' => $actor->name,
                'updated_at' => now(),
            ]);

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'Warehouse',
                activity: "Mencatat Nomor GI TUG-9 ({$cleanGi}) untuk SJ {$pickup->surat_jalan_number}",
                object: $woId,
                source: 'Mutasi Gudang',
            );

            Log::channel('warehouse')->info('Good Issue recorded', [
                'module' => 'Warehouse',
                'action' => 'record_gi',
                'wo_id' => $woId,
                'pickup_id' => $pickupId,
                'gi_number' => $cleanGi,
                'user_id' => $actor->id,
            ]);
        });
    }

    private function isWoLockedByApprovedSweeping(string $woId): bool
    {
        $approvedSweepings = DB::table('sweepings')
            ->where('status', 'DISETUJUI_GUDANG')
            ->get(['wo_ids']);

        foreach ($approvedSweepings as $swp) {
            $ids = json_decode((string) $swp->wo_ids, true);
            if (is_array($ids) && in_array($woId, $ids, true)) {
                return true;
            }
        }

        return false;
    }
}

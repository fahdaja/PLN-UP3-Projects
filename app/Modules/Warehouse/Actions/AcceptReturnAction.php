<?php

declare(strict_types=1);

namespace App\Modules\Warehouse\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Warehouse\Contracts\StockMutator;
use App\Modules\Warehouse\Exceptions\WarehouseException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

final class AcceptReturnAction
{
    public function __construct(
        private readonly StockMutator $stockMutator,
        private readonly AuditRecorder $audit,
    ) {}

    /**
     * @param  list<array{idx: int, qty_returned_accepted: float, retur_condition_note?: string|null}>  $items
     */
    public function execute(string $woId, array $items, ?string $returGiNumber, User $actor): void
    {
        DB::transaction(function () use ($woId, $items, $returGiNumber, $actor): void {
            $wo = DB::table('work_orders')->where('id', $woId)->lockForUpdate()->first();
            if ($wo === null) {
                abort(404, 'Work Order tidak ditemukan.');
            }

            if ($returGiNumber !== null && trim($returGiNumber) !== '') {
                $cleanGi = trim($returGiNumber);
                $dup = DB::table('work_orders')
                    ->where('retur_gi_number', $cleanGi)
                    ->where('id', '!=', $woId)
                    ->first();
                if ($dup !== null) {
                    throw WarehouseException::duplicateGiNumber($cleanGi, (string) $dup->no_work_order);
                }
            }

            foreach ($items as $item) {
                $mat = DB::table('wo_materials')
                    ->where('wo_id', $woId)
                    ->where('idx', (int) $item['idx'])
                    ->lockForUpdate()
                    ->first();

                if ($mat === null) {
                    continue;
                }

                $reported = (float) ($mat->qty_returned ?? 0);
                $accepted = (float) $item['qty_returned_accepted'];
                if ($accepted < 0 || $accepted > $reported) {
                    throw WarehouseException::invalidReturnQuantity($accepted, $reported);
                }

                DB::table('wo_materials')
                    ->where('wo_id', $woId)
                    ->where('idx', (int) $item['idx'])
                    ->update([
                        'qty_returned_accepted' => $accepted,
                        'retur_condition_note' => $item['retur_condition_note'] ?? null,
                    ]);

                // ONLY add accepted (fit-for-shelf) quantity back to physical stock!
                if ($accepted > 0 && ! empty($mat->kode)) {
                    $this->stockMutator->addReturnedPhysical((string) $mat->kode, $accepted);
                }
            }

            DB::table('work_orders')->where('id', $woId)->update([
                'retur_gi_number' => ($returGiNumber !== null && trim($returGiNumber) !== '') ? trim($returGiNumber) : $wo->retur_gi_number,
                'retur_status' => 'DISETUJUI_GUDANG',
                'retur_approved_at' => now()->format('d M Y H:i'),
                'retur_approved_by' => $actor->name,
                'retur_rejection_reason' => null,
                'updated_at' => now(),
            ]);

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'Warehouse',
                activity: "Menyetujui retur fisik TUG-10 (parsial/penuh) untuk WO {$wo->no_work_order}",
                object: $woId,
                source: 'Mutasi Gudang',
            );

            Log::channel('warehouse')->info('Return TUG-10 accepted', [
                'module' => 'Warehouse',
                'action' => 'accept_return',
                'wo_id' => $woId,
                'user_id' => $actor->id,
            ]);
        });
    }
}

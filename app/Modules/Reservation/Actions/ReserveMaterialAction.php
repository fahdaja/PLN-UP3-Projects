<?php

declare(strict_types=1);

namespace App\Modules\Reservation\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Warehouse\Contracts\StockMutator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

final class ReserveMaterialAction
{
    public function __construct(
        private readonly StockMutator $stockMutator,
        private readonly AuditRecorder $audit,
    ) {}

    /**
     * @param  list<array{idx: int, qty_sap: float, qty_non_sap: float}>  $items
     */
    public function execute(
        string $woId,
        ?string $reservationNumberStock,
        ?string $reservationNumberNonStock,
        array $items,
        ?string $notes,
        User $actor,
    ): void {
        DB::transaction(function () use ($woId, $reservationNumberStock, $reservationNumberNonStock, $items, $notes, $actor): void {
            $wo = DB::table('work_orders')->where('id', $woId)->lockForUpdate()->first();
            if ($wo === null) {
                abort(404, 'Work Order tidak ditemukan.');
            }

            $txItems = [];
            foreach ($items as $item) {
                $mat = DB::table('wo_materials')
                    ->where('wo_id', $woId)
                    ->where('idx', (int) $item['idx'])
                    ->lockForUpdate()
                    ->first();

                if ($mat === null) {
                    continue;
                }

                $qtySap = max(0.0, (float) $item['qty_sap']);
                $qtyNonSap = max(0.0, (float) $item['qty_non_sap']);
                $deltaSap = $qtySap - (float) ($mat->qty_reserved_sap ?? 0);

                // Allocate delta SAP stock via StockMutator (row-locked)
                if ($deltaSap > 0 && ! empty($mat->kode)) {
                    $this->stockMutator->allocate((string) $mat->kode, $deltaSap);
                } elseif ($deltaSap < 0 && ! empty($mat->kode)) {
                    $this->stockMutator->releaseAllocation((string) $mat->kode, abs($deltaSap));
                }

                $totalReserved = $qtySap + $qtyNonSap;
                DB::table('wo_materials')
                    ->where('wo_id', $woId)
                    ->where('idx', (int) $item['idx'])
                    ->update([
                        'qty_allocated' => $totalReserved,
                        'qty_reserved' => $totalReserved,
                        'qty_reserved_sap' => $qtySap,
                        'qty_reserved_non_sap' => $qtyNonSap,
                        'stock_type' => $qtySap > 0 && $qtyNonSap > 0 ? 'CAMPURAN' : ($qtySap > 0 ? 'SAP' : 'NON_SAP'),
                    ]);

                $txItems[] = [
                    'idx' => (int) $item['idx'],
                    'kode' => $mat->kode,
                    'material' => $mat->material,
                    'qty_sap' => $qtySap,
                    'qty_non_sap' => $qtyNonSap,
                ];
            }

            DB::table('work_orders')->where('id', $woId)->update([
                'reservation_status' => 'Terreservasi',
                'reservation_number' => $reservationNumberStock,
                'reservation_number_non_stock' => $reservationNumberNonStock,
                'reservation_date' => now()->format('d M Y H:i'),
                'reservation_notes' => $notes,
                'is_hold' => false,
                'updated_at' => now(),
            ]);

            DB::table('reservation_transactions')->insert([
                'id' => 'RSV-'.Str::upper(Str::random(8)),
                'wo_id' => $woId,
                'no_work_order' => (string) ($wo->no_work_order ?? $woId),
                'date' => now()->format('d M Y H:i'),
                'supervisor_name' => $actor->name,
                'vendor_name' => (string) $wo->vendor,
                'customer_name' => (string) $wo->customer_name,
                'category' => (string) $wo->category,
                'reservation_number_stock' => $reservationNumberStock,
                'reservation_number_non_stock' => $reservationNumberNonStock,
                'notes' => $notes,
                'items' => json_encode($txItems),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'Reservation',
                activity: "Mereservasi material SAP/Non-SAP untuk WO {$wo->no_work_order}",
                object: $woId,
                source: 'Reservasi Material',
            );

            Log::channel('reservation')->info('Material reserved', [
                'module' => 'Reservation',
                'action' => 'reserve_material',
                'wo_id' => $woId,
                'user_id' => $actor->id,
            ]);
        });
    }
}

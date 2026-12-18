<?php

declare(strict_types=1);

namespace App\Modules\Vendor\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Warehouse\Contracts\StockMutator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class RecordPickupTug9Action
{
    public function __construct(
        private readonly StockMutator $stockMutator,
        private readonly AuditRecorder $audit,
    ) {}

    /**
     * @param  list<array{idx: int, qty_take: float}>  $items
     */
    public function execute(string $woId, string $suratJalanNumber, array $items, ?string $notes, User $actor): string
    {
        return DB::transaction(function () use ($woId, $suratJalanNumber, $items, $notes, $actor): string {
            $wo = DB::table('work_orders')->where('id', $woId)->lockForUpdate()->first();
            if ($wo === null) {
                abort(404);
            }

            $txItems = [];
            foreach ($items as $item) {
                $qtyTake = max(0.0, (float) $item['qty_take']);
                if ($qtyTake <= 0) {
                    continue;
                }

                $mat = DB::table('wo_materials')
                    ->where('wo_id', $woId)
                    ->where('idx', (int) $item['idx'])
                    ->lockForUpdate()
                    ->first();

                if ($mat === null) {
                    continue;
                }

                $newTaken = (float) ($mat->qty_taken ?? 0) + $qtyTake;
                DB::table('wo_materials')
                    ->where('wo_id', $woId)
                    ->where('idx', (int) $item['idx'])
                    ->update([
                        'qty_taken' => $newTaken,
                        'is_taken' => true,
                        'taken_at' => now()->format('d M Y H:i'),
                    ]);

                if (! empty($mat->kode)) {
                    $this->stockMutator->deductOnPickup((string) $mat->kode, $qtyTake);
                }

                $txItems[] = [
                    'idx' => (int) $item['idx'],
                    'kode' => $mat->kode,
                    'material' => $mat->material,
                    'unit' => $mat->unit,
                    'qty_taken' => $qtyTake,
                ];
            }

            $pickupId = 'SJ-'.Str::upper(Str::random(8));
            DB::table('vendor_pickup_transactions')->insert([
                'id' => $pickupId,
                'wo_id' => $woId,
                'no_work_order' => (string) ($wo->no_work_order ?? $woId),
                'date' => now()->format('d M Y H:i'),
                'vendor_name' => (string) $wo->vendor,
                'supervisor_name' => (string) $wo->supervisor,
                'customer_name' => (string) $wo->customer_name,
                'surat_jalan_number' => trim($suratJalanNumber),
                'reservation_number' => $wo->reservation_number,
                'notes' => $notes,
                'items' => json_encode($txItems),
                'status' => 'MENUNGGU_VERIFIKASI',
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            // Auto-restore ADA_SELISIH -> SESUAI if cumulative taken now covers reserved quota
            $allMaterials = DB::table('wo_materials')->where('wo_id', $woId)->get();
            $quotaFulfilled = $allMaterials->every(
                static fn (object $m): bool => (float) ($m->qty_taken ?? 0) >= (float) ($m->qty_reserved ?? $m->qty_reksis)
            );

            $sjStatus = $wo->sj_verification_status;
            if ($sjStatus === 'ADA_SELISIH' && $quotaFulfilled) {
                $sjStatus = 'SESUAI';
            }

            $sjList = json_decode((string) ($wo->surat_jalan_list ?? '[]'), true);
            if (! is_array($sjList)) {
                $sjList = [];
            }
            $sjList[] = [
                'id' => $pickupId,
                'number' => trim($suratJalanNumber),
                'date' => now()->format('d M Y H:i'),
            ];

            DB::table('work_orders')->where('id', $woId)->update([
                'surat_jalan_number' => trim($suratJalanNumber),
                'surat_jalan_date' => now()->format('d M Y H:i'),
                'surat_jalan_list' => json_encode($sjList),
                'sj_verification_status' => $sjStatus,
                'vendor_receipt_confirmed' => true,
                'vendor_receipt_date' => now()->format('d M Y H:i'),
                'updated_at' => now(),
            ]);

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'Vendor',
                activity: "Mencatat pengambilan material TUG-9 ({$suratJalanNumber}) untuk WO {$wo->no_work_order}",
                object: $woId,
                source: 'Pengambilan Vendor',
            );

            return $pickupId;
        });
    }
}

<?php

declare(strict_types=1);

namespace App\Modules\Vendor\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use Illuminate\Support\Facades\DB;

final class SubmitReturnTug10Action
{
    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    /**
     * @param  list<array{idx: int, qty_installed: float, qty_returned: float}>  $items
     */
    public function execute(string $woId, string $slipReturNumber, array $items, ?string $notes, User $actor): void
    {
        DB::transaction(function () use ($woId, $slipReturNumber, $items, $notes, $actor): void {
            $wo = DB::table('work_orders')->where('id', $woId)->lockForUpdate()->first();
            if ($wo === null) {
                abort(404);
            }

            foreach ($items as $item) {
                DB::table('wo_materials')
                    ->where('wo_id', $woId)
                    ->where('idx', (int) $item['idx'])
                    ->update([
                        'qty_installed' => max(0.0, (float) $item['qty_installed']),
                        'qty_returned' => max(0.0, (float) $item['qty_returned']),
                    ]);
            }

            DB::table('work_orders')->where('id', $woId)->update([
                'slip_retur_number' => trim($slipReturNumber),
                'slip_retur_date' => now()->format('d M Y H:i'),
                'retur_notes' => $notes,
                'retur_status' => 'MENUNGGU_PENGAWAS',
                'vendor_realization_submitted' => true,
                'vendor_realization_date' => now()->format('d M Y H:i'),
                'updated_at' => now(),
            ]);

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'Vendor',
                activity: "Mengajukan realisasi material & retur TUG-10 ({$slipReturNumber}) untuk WO {$wo->no_work_order}",
                object: $woId,
                source: 'Pengambilan Vendor',
            );
        });
    }
}

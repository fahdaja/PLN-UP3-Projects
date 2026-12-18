<?php

declare(strict_types=1);

namespace App\Modules\Vendor\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Vendor\Exceptions\VendorException;
use Illuminate\Support\Facades\DB;

final class SubmitJasaProgressAction
{
    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    /**
     * @param  list<array{idx: int, qty_realisasi: float, catatan?: string|null}>  $jasaItems
     */
    public function execute(string $woId, array $jasaItems, User $actor): void
    {
        DB::transaction(function () use ($woId, $jasaItems, $actor): void {
            $wo = DB::table('work_orders')->where('id', $woId)->lockForUpdate()->first();
            if ($wo === null) {
                abort(404);
            }

            if ((bool) ($wo->progress_jasa_locked ?? false)) {
                throw VendorException::progressLocked($woId);
            }

            foreach ($jasaItems as $item) {
                DB::table('wo_jasa')
                    ->where('wo_id', $woId)
                    ->where('idx', (int) $item['idx'])
                    ->update([
                        'qty_realisasi' => max(0.0, (float) $item['qty_realisasi']),
                        'catatan' => $item['catatan'] ?? null,
                    ]);
            }

            $allJasa = DB::table('wo_jasa')->where('wo_id', $woId)->get();
            $totalTarget = (float) $allJasa->sum('qty_target');
            $totalReal = (float) $allJasa->sum('qty_realisasi');
            $pct = $totalTarget > 0 ? min(100.0, round(($totalReal / $totalTarget) * 100, 1)) : 0.0;

            DB::table('work_orders')->where('id', $woId)->update([
                'progress_jasa' => $pct,
                'progress' => $pct,
                'progress_status' => 'SUBMITTED',
                'progress_submitted_at' => now()->format('d M Y H:i'),
                'progress_submitted_by' => $actor->name,
                'updated_at' => now(),
            ]);

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'Vendor',
                activity: "Menginput realisasi progres jasa ({$pct}%) untuk WO {$wo->no_work_order}",
                object: $woId,
                source: 'Pengambilan Vendor',
            );
        });
    }
}

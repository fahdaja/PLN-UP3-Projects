<?php

declare(strict_types=1);

namespace App\Modules\Supervision\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use Illuminate\Support\Facades\DB;

final class ApproveReturnPengawasAction
{
    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    public function execute(string $woId, ?string $notes, User $actor): void
    {
        DB::transaction(function () use ($woId, $notes, $actor): void {
            $wo = DB::table('work_orders')->where('id', $woId)->lockForUpdate()->first();
            if ($wo === null) {
                abort(404);
            }

            DB::table('work_orders')->where('id', $woId)->update([
                'pengawas_realization_verified' => true,
                'pengawas_realization_verified_at' => now()->format('d M Y H:i'),
                'pengawas_realization_verified_by' => $actor->name,
                'pengawas_realization_notes' => $notes,
                'retur_status' => 'MENUNGGU_GUDANG',
                'updated_at' => now(),
            ]);

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'Supervision',
                activity: "Mengesahkan laporan realisasi & retur TUG-10 WO {$wo->no_work_order} untuk verifikasi Gudang",
                object: $woId,
                source: 'Verifikasi Pengawas',
            );
        });
    }
}

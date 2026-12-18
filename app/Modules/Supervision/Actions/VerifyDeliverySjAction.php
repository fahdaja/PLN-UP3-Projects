<?php

declare(strict_types=1);

namespace App\Modules\Supervision\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use Illuminate\Support\Facades\DB;

final class VerifyDeliverySjAction
{
    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    public function execute(string $pickupId, string $status, ?string $notes, User $actor): void
    {
        DB::transaction(function () use ($pickupId, $status, $notes, $actor): void {
            $pickup = DB::table('vendor_pickup_transactions')->where('id', $pickupId)->lockForUpdate()->first();
            if ($pickup === null) {
                abort(404);
            }

            DB::table('vendor_pickup_transactions')->where('id', $pickupId)->update([
                'status' => $status,
                'verified_at' => now()->format('d M Y H:i'),
                'verified_by' => $actor->name,
                'verification_notes' => $notes,
                'updated_at' => now(),
            ]);

            DB::table('work_orders')->where('id', $pickup->wo_id)->update([
                'sj_verification_status' => $status,
                'sj_verified_at' => now()->format('d M Y H:i'),
                'sj_verified_by' => $actor->name,
                'sj_verification_notes' => $notes,
                'updated_at' => now(),
            ]);

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'Supervision',
                activity: "Memverifikasi fisik SJ {$pickup->surat_jalan_number} dengan status {$status}",
                object: (string) $pickup->wo_id,
                source: 'Verifikasi Pengawas',
            );
        });
    }
}

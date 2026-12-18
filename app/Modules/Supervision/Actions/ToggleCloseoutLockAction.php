<?php

declare(strict_types=1);

namespace App\Modules\Supervision\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Supervision\Exceptions\SupervisionException;
use Illuminate\Support\Facades\DB;

final class ToggleCloseoutLockAction
{
    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    public function execute(string $woId, bool $lock, User $actor): void
    {
        DB::transaction(function () use ($woId, $lock, $actor): void {
            $wo = DB::table('work_orders')->where('id', $woId)->lockForUpdate()->first();
            if ($wo === null) {
                abort(404);
            }

            if (! $lock && $this->isWoLockedByApprovedSweeping($woId)) {
                throw SupervisionException::closeoutLockedBySweeping($woId);
            }

            if ($lock) {
                DB::table('work_orders')->where('id', $woId)->update([
                    'progress_jasa_locked' => true,
                    'progress_locked_at' => now()->format('d M Y H:i'),
                    'progress_locked_by' => $actor->name,
                    'status_before_closeout' => $wo->status,
                    'status' => 'Closeout',
                    'progress_verified_at' => now()->format('d M Y H:i'),
                    'progress_verified_by' => $actor->name,
                    'updated_at' => now(),
                ]);
            } else {
                DB::table('work_orders')->where('id', $woId)->update([
                    'progress_jasa_locked' => false,
                    'status' => $wo->status_before_closeout ?? 'Konstruksi',
                    'updated_at' => now(),
                ]);
            }

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'Supervision',
                activity: ($lock ? 'Mengunci Closeout Jasa' : 'Membuka kunci Closeout Jasa')." untuk WO {$wo->no_work_order}",
                object: $woId,
                source: 'Verifikasi Pengawas',
            );
        });
    }

    private function isWoLockedByApprovedSweeping(string $woId): bool
    {
        $approved = DB::table('sweepings')->where('status', 'DISETUJUI_GUDANG')->get(['wo_ids']);
        foreach ($approved as $swp) {
            $ids = json_decode((string) $swp->wo_ids, true);
            if (is_array($ids) && in_array($woId, $ids, true)) {
                return true;
            }
        }

        return false;
    }
}

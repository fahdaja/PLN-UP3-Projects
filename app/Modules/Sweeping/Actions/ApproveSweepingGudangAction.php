<?php

declare(strict_types=1);

namespace App\Modules\Sweeping\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Sweeping\Enums\SweepingStatus;
use App\Modules\Sweeping\Exceptions\SweepingException;
use App\Modules\Sweeping\Models\Sweeping;
use Illuminate\Support\Facades\DB;

final class ApproveSweepingGudangAction
{
    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    public function execute(string $sweepingId, ?string $gudangSignature, ?string $asmanSignature, User $actor): Sweeping
    {
        return DB::transaction(function () use ($sweepingId, $gudangSignature, $asmanSignature, $actor): Sweeping {
            $swp = Sweeping::query()->where('id', $sweepingId)->lockForUpdate()->firstOrFail();
            $current = SweepingStatus::from((string) $swp->status);

            if (! $current->canTransitionTo(SweepingStatus::DISETUJUI_GUDANG)) {
                throw SweepingException::invalidTransition($sweepingId, $current->value, SweepingStatus::DISETUJUI_GUDANG->value);
            }

            // Hard-block if any bound WO still has an empty TUG-9 GI number!
            $woIds = is_array($swp->wo_ids) ? $swp->wo_ids : [];
            $wos = DB::table('work_orders')->whereIn('id', $woIds)->get();
            foreach ($wos as $wo) {
                if (trim((string) ($wo->gi_number ?? '')) === '') {
                    throw SweepingException::missingGiNumber($sweepingId, (string) ($wo->no_work_order ?? $wo->id));
                }
            }

            $swp->status = SweepingStatus::DISETUJUI_GUDANG->value;
            $swp->approved_at = now()->format('d M Y H:i');
            $swp->ttd_gudang_name = $actor->name;
            $swp->ttd_gudang_signature = $gudangSignature;
            if ($asmanSignature !== null && trim($asmanSignature) !== '') {
                $swp->ttd_asman_name = 'Asman Konstruksi UP3 BTS';
                $swp->ttd_asman_signature = $asmanSignature;
            }
            $swp->save();

            // Mark bound WOs as Selesai (Final Lock)
            if ($woIds !== []) {
                DB::table('work_orders')->whereIn('id', $woIds)->update([
                    'status' => 'Selesai',
                    'progress' => 100,
                    'updated_at' => now(),
                ]);
            }

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'Sweeping',
                activity: "Menyetujui final Sweeping {$swp->nomor_sweeping} (DISETUJUI_GUDANG — GI & Closeout terkunci final)",
                object: $swp->id,
                source: 'Sweeping Material',
            );

            return $swp;
        });
    }
}

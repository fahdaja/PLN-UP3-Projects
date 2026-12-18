<?php

declare(strict_types=1);

namespace App\Modules\Daftung\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Daftung\Exceptions\DaftungException;
use App\Modules\Daftung\Models\Daftung;
use Illuminate\Support\Facades\DB;

final class DeleteDaftungAction
{
    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    public function execute(string $daftungId, User $actor): void
    {
        $daftung = Daftung::query()->findOrFail($daftungId);
        $woCount = DB::table('work_orders')
            ->where('daftung_id', $daftungId)
            ->when($daftung->survey_id, static fn ($q, $sid) => $q->orWhere('survey_id', $sid))
            ->count();

        if ($woCount > 0) {
            throw DaftungException::deleteBlockedByWorkOrder($daftungId, $woCount);
        }

        $name = $daftung->customer_name;
        $daftung->delete();

        $this->audit->record(
            user: $actor->name,
            role: $actor->role,
            module: 'Daftung',
            activity: "Menghapus data Daftar Tunggu {$daftungId} ({$name})",
            object: $daftungId,
            source: 'Daftar Tunggu',
        );
    }
}

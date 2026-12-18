<?php

declare(strict_types=1);

namespace App\Modules\Reservation\Actions;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use Illuminate\Support\Facades\DB;

final class SubstituteMaterialAction
{
    public function __construct(
        private readonly AuditRecorder $audit,
    ) {}

    public function execute(
        string $woId,
        int $idx,
        string $newCode,
        string $newMaterialName,
        string $reason,
        User $actor,
    ): void {
        DB::transaction(function () use ($woId, $idx, $newCode, $newMaterialName, $reason, $actor): void {
            $wo = DB::table('work_orders')->where('id', $woId)->lockForUpdate()->first();
            $mat = DB::table('wo_materials')->where('wo_id', $woId)->where('idx', $idx)->lockForUpdate()->first();
            if ($wo === null || $mat === null) {
                abort(404, 'Material WO tidak ditemukan.');
            }

            $originalName = (string) ($mat->original_material_name ?? $mat->material);

            DB::table('wo_materials')->where('wo_id', $woId)->where('idx', $idx)->update([
                'kode' => trim($newCode),
                'material' => trim($newMaterialName),
                'is_replaced' => true,
                'original_material_name' => $originalName,
                'replacement_reason' => trim($reason),
            ]);

            $subs = json_decode((string) ($wo->material_substitutions ?? '[]'), true);
            if (! is_array($subs)) {
                $subs = [];
            }
            $subs[] = [
                'idx' => $idx,
                'from' => $originalName,
                'to' => trim($newMaterialName),
                'code' => trim($newCode),
                'reason' => trim($reason),
                'by' => $actor->name,
                'at' => now()->format('d M Y H:i'),
            ];

            DB::table('work_orders')->where('id', $woId)->update([
                'material_substitutions' => json_encode($subs),
                'updated_at' => now(),
            ]);

            $this->audit->record(
                user: $actor->name,
                role: $actor->role,
                module: 'Reservation',
                activity: "Substitusi material WO {$wo->no_work_order}: {$originalName} -> {$newMaterialName} ({$reason})",
                object: $woId,
                source: 'Reservasi Material',
            );
        });
    }
}

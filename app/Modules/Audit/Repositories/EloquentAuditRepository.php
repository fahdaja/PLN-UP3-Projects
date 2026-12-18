<?php

declare(strict_types=1);

namespace App\Modules\Audit\Repositories;

use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Audit\Models\Audit;

final class EloquentAuditRepository implements AuditRecorder
{
    public function record(
        string $user,
        ?string $role,
        string $module,
        string $activity,
        string $object,
        string $source,
        ?string $requestId = null,
    ): void {
        Audit::query()->create([
            'time' => now()->format('d M Y H:i'),
            'user' => $user,
            'role' => $role,
            'module' => $module,
            'request_id' => $requestId ?? (string) request()->attributes->get('request_id', ''),
            'activity' => $activity,
            'object' => $object,
            'source' => $source,
        ]);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function latest(int $limit = 100): array
    {
        return Audit::query()
            ->orderByDesc('seq')
            ->limit($limit)
            ->get()
            ->toArray();
    }
}

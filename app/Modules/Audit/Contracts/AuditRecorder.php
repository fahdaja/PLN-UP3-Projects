<?php

declare(strict_types=1);

namespace App\Modules\Audit\Contracts;

interface AuditRecorder
{
    public function record(
        string $user,
        ?string $role,
        string $module,
        string $activity,
        string $object,
        string $source,
        ?string $requestId = null,
    ): void;
}

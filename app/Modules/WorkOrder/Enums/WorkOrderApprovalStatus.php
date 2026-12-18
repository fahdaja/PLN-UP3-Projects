<?php

declare(strict_types=1);

namespace App\Modules\WorkOrder\Enums;

enum WorkOrderApprovalStatus: string
{
    case PENDING = 'PENDING';
    case APPROVED = 'APPROVED';
    case REJECTED = 'REJECTED';

    public function canTransitionTo(self $next): bool
    {
        return match ($this) {
            self::PENDING => in_array($next, [self::APPROVED, self::REJECTED], true),
            self::REJECTED => $next === self::PENDING,
            self::APPROVED => false,
        };
    }
}

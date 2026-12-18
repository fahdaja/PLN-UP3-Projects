<?php

declare(strict_types=1);

namespace App\Modules\Sweeping\Enums;

enum SweepingStatus: string
{
    case DRAFT = 'DRAFT';
    case DIVERIFIKASI_PENGAWAS = 'DIVERIFIKASI_PENGAWAS';
    case DISETUJUI_GUDANG = 'DISETUJUI_GUDANG';

    public function canTransitionTo(self $next): bool
    {
        return match ($this) {
            self::DRAFT => $next === self::DIVERIFIKASI_PENGAWAS,
            self::DIVERIFIKASI_PENGAWAS => in_array($next, [self::DISETUJUI_GUDANG, self::DRAFT], true),
            self::DISETUJUI_GUDANG => false,
        };
    }
}

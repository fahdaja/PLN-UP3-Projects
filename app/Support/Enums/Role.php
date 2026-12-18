<?php

declare(strict_types=1);

namespace App\Support\Enums;

enum Role: string
{
    case SUPER_ADMIN = 'Super Admin';
    case ADMIN_SURVEY = 'Admin Survey';
    case ADMIN_DAFTUNG = 'Admin Daftung';
    case ADMIN_WO = 'Admin WO';
    case APPROVAL = 'Approval';
    case PENGAWAS = 'Pengawas';
    case VENDOR = 'Vendor';
    case ADMIN_GUDANG = 'Admin Gudang';

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_map(static fn (self $role): string => $role->value, self::cases());
    }

    public function isSuperAdmin(): bool
    {
        return $this === self::SUPER_ADMIN;
    }
}

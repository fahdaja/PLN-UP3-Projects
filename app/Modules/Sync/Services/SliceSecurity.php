<?php

declare(strict_types=1);

namespace App\Modules\Sync\Services;

use App\Support\Enums\Role;

final class SliceSecurity
{
    /**
     * @var array<string, list<Role>>
     */
    private const SLICE_WRITE_ROLES = [
        'surveys' => [Role::SUPER_ADMIN, Role::ADMIN_SURVEY, Role::ADMIN_DAFTUNG],
        'daftungs' => [Role::SUPER_ADMIN, Role::ADMIN_DAFTUNG, Role::ADMIN_WO],
        'work_orders' => [Role::SUPER_ADMIN, Role::ADMIN_WO, Role::APPROVAL, Role::PENGAWAS, Role::VENDOR, Role::ADMIN_GUDANG],
        'stocks' => [Role::SUPER_ADMIN, Role::ADMIN_GUDANG, Role::PENGAWAS],
        'contracts' => [Role::SUPER_ADMIN, Role::ADMIN_DAFTUNG, Role::ADMIN_WO],
        'sweepings' => [Role::SUPER_ADMIN, Role::VENDOR, Role::PENGAWAS, Role::ADMIN_GUDANG],
    ];

    public function canWriteSlice(Role $role, string $slice): bool
    {
        if ($role->isSuperAdmin()) {
            return true;
        }

        $allowed = self::SLICE_WRITE_ROLES[$slice] ?? null;

        return $allowed !== null && in_array($role, $allowed, true);
    }
}

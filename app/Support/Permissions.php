<?php

declare(strict_types=1);

namespace App\Support;

use App\Support\Enums\Role;

final class Permissions
{
    /**
     * @var array<string, list<Role>>
     */
    public const PAGE_PERMISSIONS = [
        'dashboard' => [
            Role::SUPER_ADMIN, Role::ADMIN_SURVEY, Role::ADMIN_DAFTUNG, Role::ADMIN_WO,
            Role::PENGAWAS, Role::VENDOR, Role::ADMIN_GUDANG, Role::APPROVAL,
        ],
        'survey' => [Role::SUPER_ADMIN, Role::ADMIN_SURVEY],
        'pradaftung' => [Role::SUPER_ADMIN, Role::ADMIN_DAFTUNG],
        'daftung' => [Role::SUPER_ADMIN, Role::ADMIN_DAFTUNG, Role::ADMIN_WO],
        'wo' => [Role::SUPER_ADMIN, Role::ADMIN_WO, Role::APPROVAL, Role::PENGAWAS, Role::VENDOR],
        'persetujuan-wo' => [Role::SUPER_ADMIN, Role::APPROVAL, Role::ADMIN_WO],
        'reservasi-material' => [Role::SUPER_ADMIN, Role::ADMIN_GUDANG, Role::PENGAWAS],
        'vendor-ambil' => [Role::SUPER_ADMIN, Role::VENDOR],
        'verifikasi-pengawas' => [Role::SUPER_ADMIN, Role::PENGAWAS],
        'stok-gudang' => [Role::SUPER_ADMIN, Role::ADMIN_GUDANG],
        'analisis-material' => [Role::SUPER_ADMIN, Role::ADMIN_GUDANG],
        'mutasi-material' => [Role::SUPER_ADMIN, Role::ADMIN_GUDANG],
        'sweeping-material' => [Role::SUPER_ADMIN, Role::VENDOR, Role::PENGAWAS, Role::ADMIN_GUDANG],
        'kontrak' => [Role::SUPER_ADMIN, Role::ADMIN_WO],
        'master-material' => [Role::SUPER_ADMIN, Role::ADMIN_GUDANG],
        'pengawas' => [Role::SUPER_ADMIN, Role::ADMIN_WO],
        'khs' => [Role::SUPER_ADMIN, Role::ADMIN_WO],
        'std' => [Role::SUPER_ADMIN, Role::ADMIN_SURVEY],
        'audit' => [Role::SUPER_ADMIN],
        'pengaturan' => [Role::SUPER_ADMIN],
    ];

    /**
     * Action-level RBAC (segregation of duties — read vs write).
     *
     * @var array<string, list<Role>>
     */
    public const ACTION_PERMISSIONS = [
        'wo.manage' => [Role::SUPER_ADMIN, Role::ADMIN_WO, Role::ADMIN_DAFTUNG],
        'wo.approve' => [Role::SUPER_ADMIN, Role::APPROVAL],
        'reservation.manage' => [Role::SUPER_ADMIN, Role::ADMIN_GUDANG, Role::PENGAWAS, Role::ADMIN_WO],
        'vendor.execute' => [Role::SUPER_ADMIN, Role::VENDOR, Role::PENGAWAS, Role::ADMIN_WO],
        'supervision.verify' => [Role::SUPER_ADMIN, Role::PENGAWAS],
        'warehouse.manage' => [Role::SUPER_ADMIN, Role::ADMIN_GUDANG],
        'sweeping.create' => [Role::SUPER_ADMIN, Role::VENDOR, Role::PENGAWAS, Role::ADMIN_GUDANG, Role::ADMIN_WO],
        'sweeping.verify_pengawas' => [Role::SUPER_ADMIN, Role::PENGAWAS],
        'sweeping.approve_gudang' => [Role::SUPER_ADMIN, Role::ADMIN_GUDANG, Role::APPROVAL],
    ];

    public static function canPerformAction(Role $role, string $action): bool
    {
        if ($role->isSuperAdmin()) {
            return true;
        }

        $allowed = self::ACTION_PERMISSIONS[$action] ?? null;
        if ($allowed === null) {
            return false;
        }

        return in_array($role, $allowed, true);
    }

    /**
     * @return array<string, bool>
     */
    public static function actionAccessMap(Role $role): array
    {
        $map = [];
        foreach (array_keys(self::ACTION_PERMISSIONS) as $action) {
            $map[$action] = self::canPerformAction($role, $action);
        }

        return $map;
    }

    public static function abortUnlessCan(Role $role, string $action): void
    {
        if (! self::canPerformAction($role, $action)) {
            abort(403, "Role {$role->value} tidak memiliki izin untuk aksi '{$action}'.");
        }
    }

    public static function canAccessPage(Role $role, string $pageId): bool
    {
        if ($role->isSuperAdmin()) {
            return true;
        }

        $allowed = self::PAGE_PERMISSIONS[$pageId] ?? null;
        if ($allowed === null) {
            return false;
        }

        return in_array($role, $allowed, true);
    }

    /**
     * @return array<string, bool>
     */
    public static function pageAccessMap(Role $role): array
    {
        $map = [];
        foreach (array_keys(self::PAGE_PERMISSIONS) as $pageId) {
            $map[$pageId] = self::canAccessPage($role, $pageId);
        }

        return $map;
    }
}

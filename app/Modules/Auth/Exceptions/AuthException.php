<?php

declare(strict_types=1);

namespace App\Modules\Auth\Exceptions;

use App\Support\Exceptions\ModuleException;

final class AuthException extends ModuleException
{
    public static function invalidCredentials(): self
    {
        return new self(
            module: 'Auth',
            errorCode: 'AUTH-001',
            message: 'Username atau password tidak valid.',
            statusCode: 401,
        );
    }

    public static function accountInactive(string $username): self
    {
        return new self(
            module: 'Auth',
            errorCode: 'AUTH-002',
            message: 'Akun tidak aktif. Hubungi Super Admin.',
            statusCode: 403,
            context: ['username' => $username],
        );
    }

    public static function pageForbidden(string $pageId, string $role): self
    {
        return new self(
            module: 'Auth',
            errorCode: 'AUTH-003',
            message: "Role {$role} tidak memiliki izin untuk mengakses halaman {$pageId}.",
            statusCode: 403,
            context: ['page_id' => $pageId, 'role' => $role],
        );
    }

    public static function devSwitchDisabled(): self
    {
        return new self(
            module: 'Auth',
            errorCode: 'AUTH-004',
            message: 'Fitur ganti peran cepat hanya tersedia pada environment local.',
            statusCode: 403,
        );
    }
}

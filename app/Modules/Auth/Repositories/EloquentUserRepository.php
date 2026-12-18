<?php

declare(strict_types=1);

namespace App\Modules\Auth\Repositories;

use App\Modules\Auth\Contracts\UserReader;
use App\Modules\Auth\DTO\AuthenticatedUserDto;
use App\Modules\Auth\Models\User;

final class EloquentUserRepository implements UserReader
{
    public function findByUsername(string $username): ?AuthenticatedUserDto
    {
        $user = User::query()->where('username', $username)->first();

        return $user !== null ? AuthenticatedUserDto::fromModel($user) : null;
    }

    public function listActiveUsers(): array
    {
        return User::query()
            ->where('status', 'AKTIF')
            ->orderBy('role')
            ->orderBy('name')
            ->get()
            ->map(static fn (User $user): AuthenticatedUserDto => AuthenticatedUserDto::fromModel($user))
            ->values()
            ->all();
    }
}

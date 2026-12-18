<?php

declare(strict_types=1);

namespace App\Modules\Auth\Contracts;

use App\Modules\Auth\DTO\AuthenticatedUserDto;

interface UserReader
{
    public function findByUsername(string $username): ?AuthenticatedUserDto;

    /**
     * @return list<AuthenticatedUserDto>
     */
    public function listActiveUsers(): array;
}

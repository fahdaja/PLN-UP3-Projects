<?php

declare(strict_types=1);

namespace App\Modules\Auth\Actions;

use App\Modules\Auth\Exceptions\AuthException;
use App\Modules\Auth\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;

final class AuthenticateUserAction
{
    public function execute(string $username, string $password, bool $remember = false): User
    {
        $user = User::query()->where('username', trim($username))->first();

        if ($user === null || ! Hash::check($password, $user->password)) {
            Log::channel('auth')->warning('Failed login attempt', [
                'module' => 'Auth',
                'action' => 'login',
                'username' => $username,
            ]);

            throw AuthException::invalidCredentials();
        }

        if (! $user->isActive()) {
            throw AuthException::accountInactive($user->username);
        }

        Auth::login($user, $remember);

        Log::channel('auth')->info('User logged in', [
            'module' => 'Auth',
            'action' => 'login',
            'user_id' => $user->id,
            'role' => $user->role,
        ]);

        return $user;
    }
}

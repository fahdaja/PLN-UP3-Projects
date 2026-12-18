<?php

declare(strict_types=1);

namespace App\Modules\Auth\Actions;

use App\Modules\Auth\Exceptions\AuthException;
use App\Modules\Auth\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

final class DevSwitchRoleAction
{
    public function execute(string $username): User
    {
        if (! app()->environment('local')) {
            throw AuthException::devSwitchDisabled();
        }

        $user = User::query()->where('username', $username)->first();
        if ($user === null || ! $user->isActive()) {
            throw AuthException::invalidCredentials();
        }

        Auth::login($user);

        Log::channel('auth')->info('Dev-switch role executed', [
            'module' => 'Auth',
            'action' => 'dev_switch',
            'user_id' => $user->id,
            'role' => $user->role,
        ]);

        return $user;
    }
}

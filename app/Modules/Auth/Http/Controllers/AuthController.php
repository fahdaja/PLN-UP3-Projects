<?php

declare(strict_types=1);

namespace App\Modules\Auth\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Auth\Actions\AuthenticateUserAction;
use App\Modules\Auth\Actions\DevSwitchRoleAction;
use App\Modules\Auth\Contracts\UserReader;
use App\Modules\Auth\Exceptions\AuthException;
use App\Modules\Auth\Http\Requests\LoginRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

final class AuthController extends Controller
{
    public function showLogin(UserReader $userReader): Response
    {
        $demoUsers = app()->environment('local')
            ? array_map(static fn ($u): array => $u->toArray(), $userReader->listActiveUsers())
            : [];

        return Inertia::render('Modules/Auth/Pages/Login', [
            'demoUsers' => $demoUsers,
        ]);
    }

    public function login(LoginRequest $request, AuthenticateUserAction $action): RedirectResponse
    {
        try {
            $action->execute(
                username: (string) $request->string('username'),
                password: (string) $request->string('password'),
                remember: $request->boolean('remember'),
            );

            $request->session()->regenerate();

            return redirect()->intended(route('dashboard'));
        } catch (AuthException $e) {
            return back()->withErrors([
                'username' => "[{$e->errorCode}] {$e->getMessage()}",
            ])->onlyInput('username');
        }
    }

    public function logout(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login');
    }

    public function devSwitch(Request $request, DevSwitchRoleAction $action): RedirectResponse
    {
        abort_unless(app()->environment('local'), 403, 'Dev role switch hanya aktif di environment local.');

        $username = (string) $request->string('username');
        $action->execute($username);
        $request->session()->regenerate();

        return redirect()->route('dashboard');
    }
}

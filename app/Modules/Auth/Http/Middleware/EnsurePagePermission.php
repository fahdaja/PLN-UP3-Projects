<?php

declare(strict_types=1);

namespace App\Modules\Auth\Http\Middleware;

use App\Modules\Auth\Exceptions\AuthException;
use App\Modules\Auth\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class EnsurePagePermission
{
    public function handle(Request $request, Closure $next, string $pageId): Response
    {
        /** @var User|null $user */
        $user = $request->user();
        if ($user === null) {
            return redirect()->route('login');
        }

        if (! $user->canAccessPage($pageId)) {
            $exception = AuthException::pageForbidden($pageId, $user->role);

            if ($request->expectsJson()) {
                return response()->json(
                    $exception->toErrorPayload((string) $request->attributes->get('request_id')),
                    $exception->statusCode
                );
            }

            abort(403, "[{$exception->errorCode}] {$exception->getMessage()}");
        }

        return $next($request);
    }
}

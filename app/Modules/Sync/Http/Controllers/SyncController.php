<?php

declare(strict_types=1);

namespace App\Modules\Sync\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Auth\Models\User;
use App\Modules\Sync\Services\SliceSecurity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

final class SyncController extends Controller
{
    public function versions(): JsonResponse
    {
        $versions = DB::table('slice_metas')->pluck('version', 'slice')->toArray();

        return response()->json([
            'versions' => $versions,
            'request_id' => request()->attributes->get('request_id'),
        ]);
    }

    public function sync(Request $request, SliceSecurity $security): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $validated = $request->validate([
            'slice' => ['required', 'string', 'max:64'],
            'expected_version' => ['required', 'integer', 'min:1'],
            'delta' => ['required', 'array'],
        ]);

        $slice = (string) $validated['slice'];
        $expectedVersion = (int) $validated['expected_version'];

        if (! $security->canWriteSlice($user->roleEnum(), $slice)) {
            Log::channel('sync')->warning('Unauthorized slice sync attempt', [
                'module' => 'Sync',
                'slice' => $slice,
                'role' => $user->role,
                'user_id' => $user->id,
            ]);

            return response()->json([
                'module' => 'Sync',
                'error_code' => 'SYN-001',
                'message' => "Role {$user->role} tidak diizinkan menyinkronkan slice '{$slice}'.",
                'request_id' => $request->attributes->get('request_id'),
            ], 403);
        }

        return DB::transaction(function () use ($slice, $expectedVersion, $validated, $user, $request): JsonResponse {
            $meta = DB::table('slice_metas')->where('slice', $slice)->lockForUpdate()->first();
            $currentVersion = $meta !== null ? (int) $meta->version : 1;

            if ($expectedVersion < $currentVersion) {
                return response()->json([
                    'module' => 'Sync',
                    'error_code' => 'SYN-002',
                    'message' => "Konflik versi pada slice '{$slice}' (klien: v{$expectedVersion}, server: v{$currentVersion}). Muat ulang data terbaru.",
                    'server_version' => $currentVersion,
                    'request_id' => $request->attributes->get('request_id'),
                ], 409);
            }

            $nextVersion = $currentVersion + 1;
            DB::table('slice_metas')->updateOrInsert(
                ['slice' => $slice],
                [
                    'version' => $nextVersion,
                    'recent_changes' => json_encode($validated['delta']),
                    'updated_by' => $user->username,
                    'updated_at' => now(),
                ]
            );

            Log::channel('sync')->info('Slice synced', [
                'module' => 'Sync',
                'slice' => $slice,
                'version' => $nextVersion,
                'user_id' => $user->id,
            ]);

            return response()->json([
                'status' => 'synced',
                'slice' => $slice,
                'version' => $nextVersion,
                'request_id' => $request->attributes->get('request_id'),
            ]);
        });
    }
}

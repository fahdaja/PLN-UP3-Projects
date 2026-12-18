<?php

declare(strict_types=1);

namespace App\Modules\Auth\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Support\Enums\Role;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

final class UserManagementController extends Controller
{
    public function index(): Response
    {
        $dbStatus = 'Terhubung';
        $dbDriver = (string) config('database.default');
        try {
            DB::select('SELECT 1');
        } catch (\Throwable) {
            $dbStatus = 'Terputus';
        }

        return Inertia::render('Modules/Auth/Pages/Settings', [
            'users' => User::query()
                ->where('role', '!=', Role::SUPER_ADMIN->value)
                ->orderBy('role')
                ->orderBy('name')
                ->get()
                ->toArray(),
            'roles' => array_values(array_filter(
                Role::values(),
                static fn (string $r): bool => $r !== Role::SUPER_ADMIN->value
            )),
            'vendors' => DB::table('vendors')->orderBy('name')->pluck('name')->values()->all(),
            'supervisors' => DB::table('supervisors')->orderBy('name')->pluck('name')->values()->all(),
            'systemInfo' => [
                'dbStatus' => $dbStatus,
                'dbDriver' => $dbDriver,
                'appEnv' => app()->environment(),
                'canResetSeed' => app()->environment('local'),
            ],
        ]);
    }

    public function store(Request $request, AuditRecorder $audit): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'username' => ['required', 'string', 'max:100', 'unique:users,username'],
            'password' => ['required', 'string', 'min:6', 'max:100'],
            'role' => ['required', 'string', Rule::in(Role::values())],
            'unit' => ['nullable', 'string', 'max:150'],
            'vendor_name' => ['nullable', 'string', 'max:200'],
            'supervisor_name' => ['nullable', 'string', 'max:150'],
            'nip' => ['nullable', 'string', 'max:50'],
            'phone' => ['nullable', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:150'],
        ]);

        $id = 'usr-'.Str::lower(Str::random(8));
        User::query()->create([
            'id' => $id,
            'name' => $validated['name'],
            'username' => $validated['username'],
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
            'unit' => $validated['unit'] ?? 'UP3 Banten Selatan',
            'vendor_name' => $validated['role'] === Role::VENDOR->value ? ($validated['vendor_name'] ?? null) : null,
            'supervisor_name' => $validated['role'] === Role::PENGAWAS->value ? ($validated['supervisor_name'] ?? null) : null,
            'nip' => $validated['nip'] ?? null,
            'phone' => $validated['phone'] ?? null,
            'email' => $validated['email'] ?? null,
            'status' => 'AKTIF',
        ]);

        $audit->record(
            user: (string) $request->user()?->name,
            role: $request->user()?->role,
            module: 'Auth',
            activity: "Menambahkan akun baru {$validated['username']} ({$validated['role']})",
            object: $id,
            source: 'Pengaturan',
        );

        return back()->with('success', "Akun {$validated['username']} berhasil dibuat.");
    }

    public function update(Request $request, string $userId, AuditRecorder $audit): RedirectResponse
    {
        $target = User::query()->findOrFail($userId);
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'username' => ['required', 'string', 'max:100', Rule::unique('users', 'username')->ignore($target->id)],
            'password' => ['nullable', 'string', 'min:6', 'max:100'],
            'role' => ['required', 'string', Rule::in(Role::values())],
            'unit' => ['nullable', 'string', 'max:150'],
            'vendor_name' => ['nullable', 'string', 'max:200'],
            'supervisor_name' => ['nullable', 'string', 'max:150'],
            'nip' => ['nullable', 'string', 'max:50'],
            'phone' => ['nullable', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:150'],
        ]);

        $payload = [
            'name' => $validated['name'],
            'username' => $validated['username'],
            'role' => $validated['role'],
            'unit' => $validated['unit'] ?? 'UP3 Banten Selatan',
            'vendor_name' => $validated['role'] === Role::VENDOR->value ? ($validated['vendor_name'] ?? null) : null,
            'supervisor_name' => $validated['role'] === Role::PENGAWAS->value ? ($validated['supervisor_name'] ?? null) : null,
            'nip' => $validated['nip'] ?? null,
            'phone' => $validated['phone'] ?? null,
            'email' => $validated['email'] ?? null,
        ];

        $resetPwd = ! empty($validated['password']);
        if ($resetPwd) {
            $payload['password'] = Hash::make((string) $validated['password']);
        }

        $target->update($payload);

        $audit->record(
            user: (string) $request->user()?->name,
            role: $request->user()?->role,
            module: 'Auth',
            activity: "Memperbarui akun {$target->username} ({$target->role})".($resetPwd ? ' + reset password' : ''),
            object: $target->id,
            source: 'Pengaturan',
        );

        return back()->with('success', "Akun {$target->username} berhasil diperbarui.");
    }

    public function destroy(Request $request, string $userId, AuditRecorder $audit): RedirectResponse
    {
        $target = User::query()->findOrFail($userId);
        if ($target->id === $request->user()?->id) {
            return back()->with('error', '[AUTH-007] Tidak dapat menghapus akun yang sedang Anda gunakan.');
        }

        $username = $target->username;
        $role = $target->role;
        $target->delete();

        $audit->record(
            user: (string) $request->user()?->name,
            role: $request->user()?->role,
            module: 'Auth',
            activity: "Menghapus akun pengguna {$username} ({$role})",
            object: $userId,
            source: 'Pengaturan',
        );

        return back()->with('success', "Akun {$username} berhasil dihapus.");
    }

    public function toggleStatus(Request $request, string $userId, AuditRecorder $audit): RedirectResponse
    {
        $target = User::query()->findOrFail($userId);
        if ($target->id === $request->user()?->id) {
            return back()->with('error', '[AUTH-005] Tidak dapat menonaktifkan akun yang sedang digunakan.');
        }

        $target->status = $target->status === 'AKTIF' ? 'NONAKTIF' : 'AKTIF';
        $target->save();

        $audit->record(
            user: (string) $request->user()?->name,
            role: $request->user()?->role,
            module: 'Auth',
            activity: "Mengubah status akun {$target->username} menjadi {$target->status}",
            object: $target->id,
            source: 'Pengaturan',
        );

        return back()->with('success', "Status akun {$target->username} diubah menjadi {$target->status}.");
    }

    public function updateMyPassword(Request $request, AuditRecorder $audit): RedirectResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        $validated = $request->validate([
            'password' => ['required', 'string', 'min:6', 'max:100', 'confirmed'],
        ]);

        $actor->update([
            'password' => Hash::make((string) $validated['password']),
        ]);

        $audit->record(
            user: $actor->name,
            role: $actor->role,
            module: 'Auth',
            activity: "Memperbarui password akun {$actor->username} ({$actor->role})",
            object: $actor->id,
            source: 'Pengaturan',
        );

        return back()->with('success', 'Password akun Super Admin berhasil diperbarui.');
    }

    public function resetSeed(Request $request, AuditRecorder $audit): RedirectResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        if (! app()->environment('local') || ! $actor->roleEnum()->isSuperAdmin()) {
            abort(403, '[AUTH-006] Reset seed hanya diizinkan untuk Super Admin di environment local.');
        }

        Artisan::call('db:seed', ['--force' => true]);

        $audit->record(
            user: $actor->name,
            role: $actor->role,
            module: 'Auth',
            activity: 'Menjalankan ulang seed data awal database (db:seed)',
            object: 'SYS-SEED',
            source: 'Pengaturan',
        );

        return back()->with('success', 'Seed data awal berhasil dimuat ulang.');
    }
}

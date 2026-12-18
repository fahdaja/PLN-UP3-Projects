<?php

declare(strict_types=1);

namespace App\Modules\Supervision\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Auth\Models\User;
use App\Modules\Supervision\Actions\ApproveReturnPengawasAction;
use App\Modules\Supervision\Actions\ToggleCloseoutLockAction;
use App\Modules\Supervision\Actions\VerifyDeliverySjAction;
use App\Modules\Supervision\Exceptions\SupervisionException;
use App\Support\Permissions;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

final class SupervisionController extends Controller
{
    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();
        $query = DB::table('work_orders')
            ->where('approval_status', 'APPROVED')
            ->orderByDesc('updated_at');

        if ($user->role === 'Pengawas') {
            $supName = strtolower(trim((string) ($user->supervisor_name ?? $user->name)));
            $query->where(static function ($sub) use ($supName): void {
                $sub->whereRaw('LOWER(supervisor) LIKE ?', ["%{$supName}%"])
                    ->orWhereRaw('LOWER(COALESCE(supervisor1, \'\')) LIKE ?', ["%{$supName}%"])
                    ->orWhereRaw('LOWER(COALESCE(supervisor2, \'\')) LIKE ?', ["%{$supName}%"]);
            });
        }

        $workOrders = $query
            ->get()
            ->map(static function (object $wo): array {
                $pickups = DB::table('vendor_pickup_transactions')->where('wo_id', $wo->id)->orderByDesc('created_at')->get()->map(static fn (object $p): array => (array) $p)->values()->all();

                return [...(array) $wo, 'pickups' => $pickups];
            })
            ->values()
            ->all();

        return Inertia::render('Modules/Supervision/Pages/Index', [
            'workOrders' => $workOrders,
        ]);
    }

    public function verifySj(Request $request, string $pickupId, VerifyDeliverySjAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'supervision.verify');
        $validated = $request->validate([
            'status' => ['required', 'string', 'in:SESUAI,ADA_SELISIH'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $action->execute($pickupId, (string) $validated['status'], $validated['notes'] ?? null, $user);

        return back()->with('success', "Verifikasi fisik Surat Jalan diperbarui menjadi {$validated['status']}.");
    }

    public function toggleCloseout(Request $request, string $woId, ToggleCloseoutLockAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'supervision.verify');
        $validated = $request->validate([
            'lock' => ['required', 'boolean'],
        ]);

        try {
            $action->execute($woId, (bool) $validated['lock'], $user);

            return back()->with('success', $validated['lock'] ? 'Progres jasa dikunci (Closeout).' : 'Kunci Closeout jasa dibuka kembali.');
        } catch (SupervisionException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function approveReturn(Request $request, string $woId, ApproveReturnPengawasAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'supervision.verify');

        $wo = DB::table('work_orders')->where('id', $woId)->first();
        if ($wo === null || $wo->retur_status !== 'MENUNGGU_PENGAWAS') {
            return back()->with('error', "[SPV-002] Pengesahan TUG-10 ditolak: status retur WO {$woId} bukan MENUNGGU_PENGAWAS.");
        }
        $validated = $request->validate([
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $action->execute($woId, $validated['notes'] ?? null, $user);

        return back()->with('success', "Laporan retur TUG-10 WO {$woId} disahkan Pengawas dan diteruskan ke Gudang.");
    }
}

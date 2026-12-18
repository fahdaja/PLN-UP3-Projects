<?php

declare(strict_types=1);

namespace App\Modules\Vendor\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Auth\Models\User;
use App\Modules\Vendor\Actions\RecordPickupTug9Action;
use App\Modules\Vendor\Actions\SubmitJasaProgressAction;
use App\Modules\Vendor\Actions\SubmitReturnTug10Action;
use App\Modules\Vendor\Exceptions\VendorException;
use App\Support\Permissions;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

final class VendorController extends Controller
{
    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();
        $query = DB::table('work_orders')->where('approval_status', 'APPROVED')->orderByDesc('updated_at');

        if ($user->role === 'Vendor') {
            $query->whereRaw('LOWER(vendor) = ?', [strtolower(trim((string) $user->vendor_name))]);
        }

        $workOrders = $query->get()->map(static function (object $wo): array {
            $materials = DB::table('wo_materials')->where('wo_id', $wo->id)->orderBy('idx')->get()->map(static fn (object $m): array => (array) $m)->values()->all();
            $jasa = DB::table('wo_jasa')->where('wo_id', $wo->id)->orderBy('idx')->get()->map(static fn (object $j): array => (array) $j)->values()->all();
            $pickups = DB::table('vendor_pickup_transactions')->where('wo_id', $wo->id)->orderByDesc('created_at')->get()->map(static fn (object $p): array => (array) $p)->values()->all();

            return [...(array) $wo, 'materials' => $materials, 'jasa_items' => $jasa, 'pickups' => $pickups];
        })->values()->all();

        return Inertia::render('Modules/Vendor/Pages/Index', [
            'workOrders' => $workOrders,
        ]);
    }

    public function recordPickup(Request $request, string $woId, RecordPickupTug9Action $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'vendor.execute');
        $wo = $this->assertVendorOwnership($user, $woId);

        if ((bool) ($wo->is_hold ?? false)) {
            return back()->with('error', "[VND-002] Pengambilan TUG-9 ditolak: Work Order {$wo->no_work_order} sedang dalam status HOLD.");
        }
        $validated = $request->validate([
            'surat_jalan_number' => ['required', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.idx' => ['required', 'integer'],
            'items.*.qty_take' => ['required', 'numeric', 'min:0'],
        ]);

        $action->execute($woId, (string) $validated['surat_jalan_number'], $validated['items'], $validated['notes'] ?? null, $user);

        return back()->with('success', "Surat Jalan TUG-9 ({$validated['surat_jalan_number']}) berhasil dicatat.");
    }

    public function submitProgress(Request $request, string $woId, SubmitJasaProgressAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'vendor.execute');
        $this->assertVendorOwnership($user, $woId);
        $validated = $request->validate([
            'jasa_items' => ['required', 'array', 'min:1'],
            'jasa_items.*.idx' => ['required', 'integer'],
            'jasa_items.*.qty_realisasi' => ['required', 'numeric', 'min:0'],
            'jasa_items.*.catatan' => ['nullable', 'string', 'max:300'],
        ]);

        try {
            $action->execute($woId, $validated['jasa_items'], $user);

            return back()->with('success', 'Realisasi progres jasa berhasil dikirim.');
        } catch (VendorException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function submitReturn(Request $request, string $woId, SubmitReturnTug10Action $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'vendor.execute');
        $this->assertVendorOwnership($user, $woId);
        $validated = $request->validate([
            'slip_retur_number' => ['required', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.idx' => ['required', 'integer'],
            'items.*.qty_installed' => ['required', 'numeric', 'min:0'],
            'items.*.qty_returned' => ['required', 'numeric', 'min:0'],
        ]);

        $action->execute($woId, (string) $validated['slip_retur_number'], $validated['items'], $validated['notes'] ?? null, $user);

        return back()->with('success', "Laporan realisasi & retur TUG-10 ({$validated['slip_retur_number']}) dikirim ke Pengawas.");
    }

    private function assertVendorOwnership(User $user, string $woId): object
    {
        $wo = DB::table('work_orders')->where('id', $woId)->first();
        if ($wo === null) {
            abort(404, "Work Order {$woId} tidak ditemukan.");
        }

        if ($user->role === 'Vendor' && strtolower(trim((string) $wo->vendor)) !== strtolower(trim((string) $user->vendor_name))) {
            abort(403, 'Akses ditolak: Work Order ini bukan milik vendor Anda.');
        }

        return $wo;
    }
}

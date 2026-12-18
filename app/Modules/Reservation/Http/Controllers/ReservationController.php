<?php

declare(strict_types=1);

namespace App\Modules\Reservation\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Auth\Models\User;
use App\Modules\Reservation\Actions\ReserveMaterialAction;
use App\Modules\Reservation\Actions\SubstituteMaterialAction;
use App\Modules\Reservation\Actions\ToggleHoldWorkOrderAction;
use App\Modules\Warehouse\Exceptions\WarehouseException;
use App\Support\Permissions;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

final class ReservationController extends Controller
{
    public function index(): Response
    {
        $workOrders = DB::table('work_orders')
            ->where('approval_status', 'APPROVED')
            ->orderByDesc('updated_at')
            ->get()
            ->map(static function (object $wo): array {
                $materials = DB::table('wo_materials')->where('wo_id', $wo->id)->orderBy('idx')->get()->map(static fn (object $m): array => (array) $m)->values()->all();

                return [...(array) $wo, 'materials' => $materials];
            })
            ->values()
            ->all();

        $stocks = DB::table('stocks')->get(['code', 'name', 'qty_fisik', 'qty_alokasi', 'qty_sisa', 'unit', 'status'])->keyBy('code')->toArray();

        return Inertia::render('Modules/Reservation/Pages/Index', [
            'workOrders' => $workOrders,
            'stocksByCode' => $stocks,
        ]);
    }

    public function reserve(Request $request, string $woId, ReserveMaterialAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'reservation.manage');
        $validated = $request->validate([
            'reservation_number' => ['nullable', 'string', 'max:100'],
            'reservation_number_non_stock' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.idx' => ['required', 'integer'],
            'items.*.qty_sap' => ['required', 'numeric', 'min:0'],
            'items.*.qty_non_sap' => ['required', 'numeric', 'min:0'],
        ]);

        try {
            $action->execute(
                $woId,
                $validated['reservation_number'] ?? null,
                $validated['reservation_number_non_stock'] ?? null,
                $validated['items'],
                $validated['notes'] ?? null,
                $user,
            );

            return back()->with('success', "Reservasi material untuk WO {$woId} berhasil disimpan.");
        } catch (WarehouseException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function toggleHold(Request $request, string $woId, ToggleHoldWorkOrderAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'reservation.manage');
        $validated = $request->validate([
            'hold' => ['required', 'boolean'],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $action->execute($woId, (bool) $validated['hold'], $validated['reason'] ?? null, $user);

            return back()->with('success', $validated['hold'] ? 'Reservasi WO di-Hold dan alokasi dilepas.' : 'Reservasi WO di-Unhold dan alokasi dikembalikan.');
        } catch (WarehouseException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function substitute(Request $request, string $woId, SubstituteMaterialAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'reservation.manage');
        $validated = $request->validate([
            'idx' => ['required', 'integer', 'min:0'],
            'new_code' => ['required', 'string', 'max:64'],
            'new_material' => ['required', 'string', 'max:255'],
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $action->execute(
            $woId,
            (int) $validated['idx'],
            (string) $validated['new_code'],
            (string) $validated['new_material'],
            (string) $validated['reason'],
            $user,
        );

        return back()->with('success', 'Substitusi material berhasil dicatat.');
    }

    public function analysis(): Response
    {
        $stocks = DB::table('stocks')->orderBy('category')->orderBy('code')->get();
        $woDemands = DB::table('wo_materials')
            ->join('work_orders', 'work_orders.id', '=', 'wo_materials.wo_id')
            ->whereNotIn('work_orders.status', ['Selesai', 'Dibatalkan'])
            ->selectRaw('wo_materials.kode, SUM(wo_materials.qty_reksis) as total_reksis, SUM(COALESCE(wo_materials.qty_taken, 0)) as total_taken')
            ->whereNotNull('wo_materials.kode')
            ->groupBy('wo_materials.kode')
            ->get()
            ->keyBy('kode');

        $rows = $stocks->map(static function (object $st) use ($woDemands): array {
            $demand = $woDemands->get($st->code);
            $kebutuhan = $demand !== null ? max(0.0, (float) $demand->total_reksis - (float) $demand->total_taken) : 0.0;
            $sisa = (float) $st->qty_sisa;
            $selisih = $sisa - $kebutuhan;

            return [
                'code' => (string) $st->code,
                'name' => (string) $st->name,
                'category' => (string) $st->category,
                'unit' => (string) $st->unit,
                'qty_fisik' => (float) $st->qty_fisik,
                'qty_alokasi' => (float) $st->qty_alokasi,
                'qty_sisa' => $sisa,
                'kebutuhan_aktif' => $kebutuhan,
                'selisih' => $selisih,
                'status_analisis' => $selisih < 0 ? 'Kurang' : ($sisa <= 5 ? 'Menipis' : 'Cukup'),
            ];
        })->values()->all();

        return Inertia::render('Modules/Reservation/Pages/Analysis', [
            'rows' => $rows,
        ]);
    }
}

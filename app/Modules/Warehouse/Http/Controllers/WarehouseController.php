<?php

declare(strict_types=1);

namespace App\Modules\Warehouse\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Warehouse\Actions\AcceptReturnAction;
use App\Modules\Warehouse\Actions\RecordGoodIssueAction;
use App\Modules\Warehouse\Exceptions\WarehouseException;
use App\Modules\Warehouse\Models\Stock;
use App\Support\Permissions;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

final class WarehouseController extends Controller
{
    public function stocks(): Response
    {
        $stocks = Stock::query()->orderBy('category')->orderBy('code')->get();
        $woDemands = DB::table('wo_materials')
            ->join('work_orders', 'work_orders.id', '=', 'wo_materials.wo_id')
            ->whereNotIn('work_orders.status', ['Selesai', 'Dibatalkan'])
            ->selectRaw('wo_materials.kode, SUM(wo_materials.qty_reksis) as total_reksis, SUM(COALESCE(wo_materials.qty_taken, 0)) as total_taken')
            ->whereNotNull('wo_materials.kode')
            ->groupBy('wo_materials.kode')
            ->get()
            ->keyBy('kode');

        $analysisRows = $stocks->map(static function (Stock $st) use ($woDemands): array {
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

        return Inertia::render('Modules/Warehouse/Pages/Stocks', [
            'stocks' => $stocks->toArray(),
            'analysisRows' => $analysisRows,
        ]);
    }

    public function adjustStock(Request $request, string $code, AuditRecorder $audit): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'warehouse.manage');

        $validated = $request->validate([
            'qty_fisik' => ['required', 'numeric', 'min:0'],
            'qty_sap' => ['nullable', 'numeric', 'min:0'],
            'qty_mrwi' => ['nullable', 'numeric', 'min:0'],
        ]);

        $stock = Stock::query()->findOrFail($code);
        $stock->qty_fisik = (float) $validated['qty_fisik'];
        $stock->qty_sap = isset($validated['qty_sap']) ? (float) $validated['qty_sap'] : $stock->qty_sap;
        $stock->qty_mrwi = isset($validated['qty_mrwi']) ? (float) $validated['qty_mrwi'] : $stock->qty_mrwi;
        $stock->recalculate();
        $stock->save();

        $audit->record(
            user: (string) $request->user()?->name,
            role: $request->user()?->role,
            module: 'Warehouse',
            activity: "Menyesuaikan stok fisik {$stock->code} menjadi {$stock->qty_fisik} {$stock->unit}",
            object: $stock->code,
            source: 'Stok Gudang',
        );

        return back()->with('success', "Stok material {$stock->code} berhasil diperbarui.");
    }

    public function mutations(): Response
    {
        $pickups = DB::table('vendor_pickup_transactions')
            ->orderByDesc('created_at')
            ->get()
            ->map(static fn (object $r): array => [
                ...(array) $r,
                'items' => json_decode((string) $r->items, true) ?? [],
            ])
            ->values()
            ->all();

        $returns = DB::table('work_orders')
            ->whereIn('retur_status', ['MENUNGGU_GUDANG', 'DISETUJUI_GUDANG', 'RETUR_DITOLAK'])
            ->orderByDesc('updated_at')
            ->get()
            ->map(static function (object $wo): array {
                $materials = DB::table('wo_materials')
                    ->where('wo_id', $wo->id)
                    ->where('qty_returned', '>', 0)
                    ->orderBy('idx')
                    ->get()
                    ->map(static fn (object $m): array => (array) $m)
                    ->values()
                    ->all();

                return [
                    ...(array) $wo,
                    'return_materials' => $materials,
                ];
            })
            ->values()
            ->all();

        return Inertia::render('Modules/Warehouse/Pages/Mutations', [
            'pickups' => $pickups,
            'returns' => $returns,
        ]);
    }

    public function recordGi(Request $request, string $pickupId, RecordGoodIssueAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'warehouse.manage');
        $validated = $request->validate([
            'gi_number' => ['required', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $action->execute($pickupId, (string) $validated['gi_number'], $validated['notes'] ?? null, $user);

            return back()->with('success', "Nomor GI {$validated['gi_number']} berhasil disimpan.");
        } catch (WarehouseException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function acceptReturn(Request $request, string $woId, AcceptReturnAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'warehouse.manage');
        $validated = $request->validate([
            'retur_gi_number' => ['nullable', 'string', 'max:100'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.idx' => ['required', 'integer'],
            'items.*.qty_returned_accepted' => ['required', 'numeric', 'min:0'],
            'items.*.retur_condition_note' => ['nullable', 'string', 'max:300'],
        ]);

        try {
            $action->execute($woId, $validated['items'], $validated['retur_gi_number'] ?? null, $user);

            return back()->with('success', "Retur fisik TUG-10 untuk WO {$woId} disetujui Gudang.");
        } catch (WarehouseException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function rejectReturn(Request $request, string $woId, AuditRecorder $audit): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'warehouse.manage');
        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:500'],
        ]);

        DB::table('work_orders')->where('id', $woId)->update([
            'retur_status' => 'RETUR_DITOLAK',
            'retur_rejected_at' => now()->format('d M Y H:i'),
            'retur_rejected_by' => $user->name,
            'retur_rejection_reason' => (string) $validated['reason'],
            'updated_at' => now(),
        ]);

        $audit->record(
            user: $user->name,
            role: $user->role,
            module: 'Warehouse',
            activity: "Menolak retur TUG-10 WO {$woId}: {$validated['reason']}",
            object: $woId,
            source: 'Mutasi Gudang',
        );

        return back()->with('success', "Retur TUG-10 WO {$woId} ditolak dan dikembalikan ke Vendor.");
    }

    public function destroyPickup(Request $request, string $pickupId, AuditRecorder $audit): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        if (! $user->roleEnum()->isSuperAdmin()) {
            abort(403, 'Hanya Super Admin yang dapat menghapus transaksi mutasi gudang.');
        }

        $pickup = DB::table('vendor_pickup_transactions')->where('id', $pickupId)->first();
        if ($pickup === null) {
            return back()->with('error', 'Transaksi Surat Jalan tidak ditemukan.');
        }

        if ($this->isLockedInFinalSweeping((string) $pickup->wo_id)) {
            return back()->with('error', "Transaksi SJ {$pickup->surat_jalan_number} tidak dapat dihapus karena WO sudah masuk Sweeping Final.");
        }

        DB::transaction(static function () use ($pickup): void {
            $items = json_decode((string) $pickup->items, true);
            if (is_array($items)) {
                foreach ($items as $item) {
                    $idx = (int) ($item['idx'] ?? -1);
                    $qtyTake = (float) ($item['qty_take'] ?? $item['qty'] ?? 0);
                    if ($idx >= 0 && $qtyTake > 0) {
                        $mat = DB::table('wo_materials')
                            ->where('wo_id', $pickup->wo_id)
                            ->where('idx', $idx)
                            ->lockForUpdate()
                            ->first();
                        if ($mat !== null) {
                            $newTaken = max(0.0, (float) ($mat->qty_taken ?? 0) - $qtyTake);
                            DB::table('wo_materials')
                                ->where('wo_id', $pickup->wo_id)
                                ->where('idx', $idx)
                                ->update(['qty_taken' => $newTaken, 'updated_at' => now()]);
                        }
                    }
                }
            }

            DB::table('vendor_pickup_transactions')->where('id', $pickup->id)->delete();
        });

        $audit->record(
            user: $user->name,
            role: $user->role,
            module: 'Warehouse',
            activity: "Menghapus transaksi mutasi SJ {$pickup->surat_jalan_number} (WO {$pickup->no_work_order}) beserta rollback qty diambil",
            object: (string) $pickup->id,
            source: 'Mutasi Gudang',
        );

        return back()->with('success', "Transaksi Surat Jalan {$pickup->surat_jalan_number} berhasil dihapus.");
    }

    public function resetReturn(Request $request, string $woId, AuditRecorder $audit): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        if (! $user->roleEnum()->isSuperAdmin()) {
            abort(403, 'Hanya Super Admin yang dapat menghapus data retur TUG-10.');
        }

        $wo = DB::table('work_orders')->where('id', $woId)->first();
        if ($wo === null) {
            return back()->with('error', 'Work Order tidak ditemukan.');
        }

        if ($this->isLockedInFinalSweeping($woId)) {
            return back()->with('error', "Data retur WO {$wo->no_work_order} tidak dapat dihapus karena sudah masuk Sweeping Final.");
        }

        DB::transaction(static function () use ($woId): void {
            DB::table('work_orders')->where('id', $woId)->update([
                'retur_status' => null,
                'slip_retur_number' => null,
                'retur_gi_number' => null,
                'retur_rejection_reason' => null,
                'retur_rejected_at' => null,
                'retur_rejected_by' => null,
                'updated_at' => now(),
            ]);

            DB::table('wo_materials')->where('wo_id', $woId)->update([
                'qty_returned' => 0,
                'qty_returned_accepted' => null,
                'retur_condition_note' => null,
                'updated_at' => now(),
            ]);
        });

        $audit->record(
            user: $user->name,
            role: $user->role,
            module: 'Warehouse',
            activity: "Menghapus/mereset data retur TUG-10 untuk WO {$wo->no_work_order}",
            object: $woId,
            source: 'Mutasi Gudang',
        );

        return back()->with('success', "Data retur TUG-10 untuk WO {$wo->no_work_order} berhasil dihapus.");
    }

    private function isLockedInFinalSweeping(string $woId): bool
    {
        return DB::table('sweepings')
            ->where('status', 'DISETUJUI_GUDANG')
            ->get(['wo_ids'])
            ->contains(static function (object $row) use ($woId): bool {
                $ids = json_decode((string) $row->wo_ids, true);

                return is_array($ids) && in_array($woId, $ids, true);
            });
    }
}

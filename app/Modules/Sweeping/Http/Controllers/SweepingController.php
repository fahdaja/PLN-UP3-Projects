<?php

declare(strict_types=1);

namespace App\Modules\Sweeping\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\Sweeping\Actions\ApproveSweepingGudangAction;
use App\Modules\Sweeping\Actions\CreateSweepingAction;
use App\Modules\Sweeping\Enums\SweepingStatus;
use App\Modules\Sweeping\Exceptions\SweepingException;
use App\Modules\Sweeping\Models\Sweeping;
use App\Support\Permissions;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class SweepingController extends Controller
{
    public function index(): Response
    {
        $workOrders = DB::table('work_orders')
            ->where('approval_status', 'APPROVED')
            ->orderByDesc('updated_at')
            ->get()
            ->map(static function (object $wo): array {
                $hasTug9 = ! empty($wo->surat_jalan_number);
                $hasGi = ! empty($wo->gi_number);
                $closeout = (bool) ($wo->progress_jasa_locked ?? false);
                $returDone = $wo->retur_status === 'DISETUJUI_GUDANG' || empty($wo->slip_retur_number);

                return [
                    ...(array) $wo,
                    'eligibility' => [
                        'tug9' => $hasTug9,
                        'gi' => $hasGi,
                        'closeout' => $closeout,
                        'retur' => $returDone,
                        'ready' => $hasTug9 && $closeout && $returDone,
                    ],
                ];
            })
            ->values()
            ->all();

        $sweepings = Sweeping::query()->with('items')->orderByDesc('created_at')->get()->toArray();

        return Inertia::render('Modules/Sweeping/Pages/Index', [
            'workOrders' => $workOrders,
            'sweepings' => $sweepings,
        ]);
    }

    public function store(Request $request, CreateSweepingAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'sweeping.create');
        $validated = $request->validate([
            'wo_ids' => ['required', 'array', 'min:1'],
            'wo_ids.*' => ['required', 'string', 'exists:work_orders,id'],
            'vendor_signature' => ['nullable', 'string'],
        ]);

        try {
            $swp = $action->execute($validated['wo_ids'], $validated['vendor_signature'] ?? null, $user);

            return back()->with('success', "Dokumen Sweeping {$swp->nomor_sweeping} berhasil dibuat (DRAFT).");
        } catch (SweepingException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function verifyPengawas(Request $request, string $sweepingId, AuditRecorder $audit): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'sweeping.verify_pengawas');
        $validated = $request->validate([
            'signature' => ['nullable', 'string'],
        ]);

        $swp = Sweeping::query()->findOrFail($sweepingId);
        $current = SweepingStatus::from((string) $swp->status);
        if (! $current->canTransitionTo(SweepingStatus::DIVERIFIKASI_PENGAWAS)) {
            $e = SweepingException::invalidTransition($sweepingId, $current->value, SweepingStatus::DIVERIFIKASI_PENGAWAS->value);

            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }

        $swp->status = SweepingStatus::DIVERIFIKASI_PENGAWAS->value;
        $swp->verified_at = now()->format('d M Y H:i');
        $swp->ttd_pengawas_name = $user->name;
        $swp->ttd_pengawas_signature = $validated['signature'] ?? null;
        $swp->rejection_reason = null;
        $swp->save();

        $audit->record(
            user: $user->name,
            role: $user->role,
            module: 'Sweeping',
            activity: "Memverifikasi Sweeping {$swp->nomor_sweeping} (DIVERIFIKASI_PENGAWAS)",
            object: $swp->id,
            source: 'Sweeping Material',
        );

        return back()->with('success', "Sweeping {$swp->nomor_sweeping} diverifikasi Pengawas.");
    }

    public function approveGudang(Request $request, string $sweepingId, ApproveSweepingGudangAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'sweeping.approve_gudang');
        $validated = $request->validate([
            'gudang_signature' => ['nullable', 'string'],
            'asman_signature' => ['nullable', 'string'],
        ]);

        try {
            $swp = $action->execute(
                $sweepingId,
                $validated['gudang_signature'] ?? null,
                $validated['asman_signature'] ?? null,
                $user,
            );

            return back()->with('success', "Sweeping {$swp->nomor_sweeping} disetujui final Gudang (Final Lock aktif).");
        } catch (SweepingException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function returnToDraft(Request $request, string $sweepingId, AuditRecorder $audit): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'sweeping.approve_gudang');
        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $swp = Sweeping::query()->findOrFail($sweepingId);
        $current = SweepingStatus::from((string) $swp->status);
        if (! $current->canTransitionTo(SweepingStatus::DRAFT)) {
            $e = SweepingException::invalidTransition($sweepingId, $current->value, SweepingStatus::DRAFT->value);

            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }

        $swp->status = SweepingStatus::DRAFT->value;
        $swp->rejection_reason = (string) $validated['reason'];
        $swp->rejected_by = $user->name;
        $swp->rejected_at = now()->format('d M Y H:i');
        $swp->save();

        $audit->record(
            user: $user->name,
            role: $user->role,
            module: 'Sweeping',
            activity: "Mengembalikan Sweeping {$swp->nomor_sweeping} ke DRAFT: {$validated['reason']}",
            object: $swp->id,
            source: 'Sweeping Material',
        );

        return back()->with('success', "Sweeping {$swp->nomor_sweeping} dikembalikan ke DRAFT.");
    }

    public function exportCsv(string $sweepingId): StreamedResponse
    {
        $swp = Sweeping::query()->with('items')->findOrFail($sweepingId);
        $filename = 'Sweeping-'.str_replace(['/', ' '], '_', $swp->nomor_sweeping).'.csv';

        return response()->streamDownload(function () use ($swp): void {
            $out = fopen('php://output', 'w');
            if ($out === false) {
                return;
            }
            fputcsv($out, ['Nomor Sweeping', $swp->nomor_sweeping, 'Pelaksana', $swp->pelaksana, 'Status', $swp->status]);
            fputcsv($out, ['Kode', 'Material', 'Vol Ambil', 'Sat', 'No TUG-9 / GI', 'Vol Terpasang', 'Vol Retur', 'No TUG-10']);
            foreach ($swp->items as $item) {
                fputcsv($out, [
                    $item->kode,
                    $item->material,
                    $item->vol_pengambilan,
                    $item->sat_pengambilan,
                    $item->no_tug9,
                    $item->vol_terpasang,
                    $item->vol_dikembalikan,
                    $item->no_tug10,
                ]);
            }
            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    public function destroy(Request $request, string $sweepingId, AuditRecorder $audit): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        abort_unless($user->roleEnum()->isSuperAdmin(), 403, 'Hanya Super Admin yang dapat menghapus dokumen Sweeping.');

        $swp = Sweeping::query()->findOrFail($sweepingId);
        $nomor = (string) $swp->nomor_sweeping;
        $swp->delete();

        $audit->record($user->name, $user->role, 'Sweeping', "Menghapus dokumen Sweeping {$nomor} (Super Admin override)", $sweepingId, 'Sweeping Material');

        return back()->with('success', "Dokumen Sweeping {$nomor} berhasil dihapus.");
    }
}

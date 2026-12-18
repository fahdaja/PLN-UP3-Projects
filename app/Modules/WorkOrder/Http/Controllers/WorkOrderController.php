<?php

declare(strict_types=1);

namespace App\Modules\WorkOrder\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Contracts\AuditRecorder;
use App\Modules\Auth\Models\User;
use App\Modules\MasterData\Contracts\MasterDataReader;
use App\Modules\WorkOrder\Actions\ApproveWorkOrderAction;
use App\Modules\WorkOrder\Actions\IssueWorkOrderAction;
use App\Modules\WorkOrder\Actions\ReassignSupervisorAction;
use App\Modules\WorkOrder\Actions\RejectWorkOrderAction;
use App\Modules\WorkOrder\Actions\ResubmitWorkOrderAction;
use App\Modules\WorkOrder\Actions\UpdateWoVolumeAction;
use App\Modules\WorkOrder\Enums\WorkOrderApprovalStatus;
use App\Modules\WorkOrder\Exceptions\WorkOrderException;
use App\Modules\WorkOrder\Models\WorkOrder;
use App\Support\Permissions;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

final class WorkOrderController extends Controller
{
    public function index(Request $request, MasterDataReader $masterReader): Response
    {
        /** @var User $user */
        $user = $request->user();
        $query = WorkOrder::query()->with(['materials', 'jasaItems'])->orderByDesc('created_at');

        if ($user->role === 'Vendor') {
            $query->whereRaw('LOWER(vendor) = ?', [strtolower(trim((string) $user->vendor_name))]);
        } elseif ($user->role === 'Pengawas') {
            $supName = strtolower(trim((string) ($user->supervisor_name ?? $user->name)));
            $query->where(static function ($sub) use ($supName): void {
                $sub->whereRaw('LOWER(supervisor) LIKE ?', ["%{$supName}%"])
                    ->orWhereRaw('LOWER(COALESCE(supervisor1, \'\')) LIKE ?', ["%{$supName}%"])
                    ->orWhereRaw('LOWER(COALESCE(supervisor2, \'\')) LIKE ?', ["%{$supName}%"]);
            });
        }

        $master = $masterReader->getOverviewPayload();
        $daftungs = DB::table('daftungs')->orderByDesc('created_at')->get()->map(static fn (object $r): array => (array) $r)->values()->all();

        return Inertia::render('Modules/WorkOrder/Pages/Index', [
            'workOrders' => $query->get()->toArray(),
            'daftungs' => $daftungs,
            'contracts' => array_values(array_filter(
                $master['contracts'],
                static fn (array $c): bool => strtoupper((string) ($c['status'] ?? '')) === 'AKTIF'
            )),
            'supervisors' => $master['supervisors'],
        ]);
    }

    public function store(Request $request, IssueWorkOrderAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'wo.manage');

        if ($request->has('packages')) {
            $validated = $request->validate([
                'daftung_id' => ['required', 'string', 'exists:daftungs,id'],
                'creator_name' => ['nullable', 'string', 'max:150'],
                'creator_role' => ['nullable', 'string', 'max:100'],
                'creator_signature' => ['nullable', 'string'],
                'catatan' => ['nullable', 'string', 'max:500'],
                'packages' => ['required', 'array', 'min:1', 'max:3'],
                'packages.*.category' => ['required', 'string', 'in:Paket 1,Paket 2,Tiang'],
                'packages.*.contract_id' => ['required', 'string', 'exists:contracts,id'],
                'packages.*.supervisor1' => ['nullable', 'string', 'max:150'],
                'packages.*.supervisor2' => ['nullable', 'string', 'max:150'],
                'packages.*.narahubung' => ['nullable', 'string', 'max:150'],
                'packages.*.phone' => ['nullable', 'string', 'max:50'],
            ]);

            try {
                $issued = DB::transaction(static function () use ($validated, $action, $user): array {
                    $results = [];
                    foreach ($validated['packages'] as $pkg) {
                        $results[] = $action->execute([
                            'daftung_id' => $validated['daftung_id'],
                            'contract_id' => $pkg['contract_id'],
                            'category' => $pkg['category'],
                            'supervisor1' => $pkg['supervisor1'] ?? null,
                            'supervisor2' => $pkg['supervisor2'] ?? null,
                            'narahubung' => $pkg['narahubung'] ?? null,
                            'phone' => $pkg['phone'] ?? null,
                            'creator_name' => $validated['creator_name'] ?? null,
                            'creator_role' => $validated['creator_role'] ?? null,
                            'creator_signature' => $validated['creator_signature'] ?? null,
                            'catatan' => $validated['catatan'] ?? null,
                        ], $user);
                    }

                    return $results;
                });

                $numbers = implode(', ', array_map(static fn (WorkOrder $w): string => $w->no_work_order, $issued));
                $count = count($issued);

                return back()->with('success', "{$count} Work Order ({$numbers}) berhasil diterbitkan dan dikirim ke Asman Konstruksi.");
            } catch (WorkOrderException $e) {
                return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
            }
        }

        $validated = $request->validate([
            'daftung_id' => ['required', 'string', 'exists:daftungs,id'],
            'contract_id' => ['required', 'string', 'exists:contracts,id'],
            'category' => ['required', 'string', 'in:Paket 1,Paket 2,Tiang'],
            'supervisor1' => ['nullable', 'string', 'max:150'],
            'supervisor2' => ['nullable', 'string', 'max:150'],
            'narahubung' => ['nullable', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:50'],
            'creator_name' => ['nullable', 'string', 'max:150'],
            'creator_role' => ['nullable', 'string', 'max:100'],
            'creator_signature' => ['nullable', 'string'],
            'catatan' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $wo = $action->execute($validated, $user);

            return back()->with('success', "Work Order {$wo->no_work_order} berhasil diterbitkan dan dikirim ke Asman Konstruksi.");
        } catch (WorkOrderException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function updateVolume(Request $request, string $woId, UpdateWoVolumeAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        $validated = $request->validate([
            'materials' => ['sometimes', 'array'],
            'materials.*.idx' => ['required', 'integer'],
            'materials.*.qty_reksis' => ['required', 'numeric', 'min:0'],
            'jasaItems' => ['sometimes', 'array'],
            'jasaItems.*.idx' => ['required', 'integer'],
            'jasaItems.*.qty_target' => ['required', 'numeric', 'min:0'],
        ]);

        try {
            $action->execute(
                $woId,
                $validated['materials'] ?? [],
                $validated['jasaItems'] ?? [],
                $user,
            );

            return back()->with('success', "Volume rencana RAB untuk WO {$woId} berhasil diperbarui.");
        } catch (WorkOrderException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function approvalQueue(): Response
    {
        $pending = WorkOrder::query()
            ->with(['materials', 'jasaItems'])
            ->whereIn('approval_status', [
                WorkOrderApprovalStatus::PENDING->value,
                WorkOrderApprovalStatus::REJECTED->value,
                WorkOrderApprovalStatus::APPROVED->value,
            ])
            ->orderByRaw("CASE WHEN approval_status = 'PENDING' THEN 0 WHEN approval_status = 'REJECTED' THEN 1 ELSE 2 END")
            ->orderByDesc('created_at')
            ->get()
            ->toArray();

        return Inertia::render('Modules/WorkOrder/Pages/Approval', [
            'workOrders' => $pending,
        ]);
    }

    public function approve(Request $request, string $woId, ApproveWorkOrderAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'wo.approve');
        $validated = $request->validate([
            'signature' => ['required', 'string'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $wo = $action->execute($woId, (string) $validated['signature'], $validated['notes'] ?? null, $user);

            return back()->with('success', "WO {$wo->no_work_order} disetujui Asman Konstruksi dan masuk tahap Konstruksi.");
        } catch (WorkOrderException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function reject(Request $request, string $woId, RejectWorkOrderAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'wo.approve');
        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:500'],
        ]);

        try {
            $wo = $action->execute($woId, (string) $validated['reason'], $user);

            return back()->with('success', "WO {$wo->no_work_order} dikembalikan untuk revisi.");
        } catch (WorkOrderException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function resubmit(Request $request, string $woId, ResubmitWorkOrderAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        try {
            $wo = $action->execute($woId, $user);

            return back()->with('success', "WO {$wo->no_work_order} berhasil diajukan ulang ke Asman Konstruksi.");
        } catch (WorkOrderException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function reassignSupervisor(Request $request, string $woId, ReassignSupervisorAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        Permissions::abortUnlessCan($user->roleEnum(), 'wo.manage');
        $validated = $request->validate([
            'slot' => ['required', 'string', 'in:Pengawas 1,Pengawas 2'],
            'new_supervisor' => ['required', 'string', 'max:150'],
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $wo = $action->execute(
            $woId,
            (string) $validated['slot'],
            (string) $validated['new_supervisor'],
            (string) $validated['reason'],
            $user,
        );

        return back()->with('success', "{$validated['slot']} pada WO {$wo->no_work_order} berhasil diganti.");
    }

    public function destroy(Request $request, string $woId, AuditRecorder $audit): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        if (! $user->roleEnum()->isSuperAdmin()) {
            $e = WorkOrderException::deleteForbidden();

            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }

        $wo = WorkOrder::query()->findOrFail($woId);
        $noWo = (string) $wo->no_work_order;
        $wo->delete();

        $audit->record(
            user: $user->name,
            role: $user->role,
            module: 'WorkOrder',
            activity: "Menghapus Work Order {$noWo} (override Super Admin)",
            object: $woId,
            source: 'Work Order',
        );

        return back()->with('success', "Work Order {$noWo} berhasil dihapus.");
    }
}

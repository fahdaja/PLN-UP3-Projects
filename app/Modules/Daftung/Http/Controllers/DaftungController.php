<?php

declare(strict_types=1);

namespace App\Modules\Daftung\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Auth\Models\User;
use App\Modules\Daftung\Actions\DeleteDaftungAction;
use App\Modules\Daftung\Actions\RequestSurveyRevisionAction;
use App\Modules\Daftung\Actions\VerifyAp2tSurveyAction;
use App\Modules\Daftung\Exceptions\DaftungException;
use App\Modules\Daftung\Models\Daftung;
use App\Modules\Survey\Models\Survey;
use App\Modules\Survey\Services\RabCalculatorRegistry;
use App\Support\Enums\Role;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

final class DaftungController extends Controller
{
    public function pradaftung(Request $request, RabCalculatorRegistry $rabRegistry): Response
    {
        /** @var User $user */
        $user = $request->user();
        $canVerify = in_array($user->roleEnum(), [Role::SUPER_ADMIN, Role::ADMIN_DAFTUNG], true);

        $surveys = Survey::query()->with('poles')->orderByDesc('updated_at')->get();
        $woBySurvey = DB::table('work_orders')
            ->whereNotNull('survey_id')
            ->get(['id', 'survey_id', 'no_work_order', 'status'])
            ->groupBy('survey_id');

        $queue = $surveys->map(static function (Survey $s) use ($woBySurvey, $rabRegistry): array {
            $related = $woBySurvey->get($s->id, collect());
            $rab = $rabRegistry->calculateAll($s);
            $arr = $s->toArray();
            unset($arr['location_photos'], $arr['poles']);

            return [
                ...$arr,
                'woCount' => $related->count(),
                'woApproved' => $related->contains(static fn (object $w): bool => in_array($w->status, ['Konstruksi', 'Closeout', 'Selesai'], true)),
                'rabGrandTotal' => $rab['grand_total'],
            ];
        })->values()->all();

        return Inertia::render('Modules/Daftung/Pages/Pradaftung', [
            'queue' => $queue,
            'canVerifyAp2t' => $canVerify,
        ]);
    }

    public function verify(Request $request, string $surveyId, VerifyAp2tSurveyAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        $validated = $request->validate([
            'idpel' => ['nullable', 'string', 'max:50'],
            'payment_status' => ['nullable', 'string', 'in:Sudah Bayar,Belum Bayar'],
            'payment_date' => ['nullable', 'string', 'max:40'],
            'is_name_changed' => ['nullable', 'boolean'],
            'new_customer_name' => ['nullable', 'string', 'max:200'],
            'daya_baru' => ['nullable', 'string', 'max:50'],
            'location' => ['nullable', 'string', 'max:255'],
            'nidi' => ['nullable', 'boolean'],
            'slo' => ['nullable', 'boolean'],
        ]);

        try {
            $daftung = $action->execute($surveyId, $validated, $user);

            if ($daftung !== null) {
                return back()->with('success', "Verifikasi AP2T berhasil! {$daftung->customer_name} berstatus Sudah Bayar ({$daftung->id}) dan siap Apply WO.");
            }

            return back()->with('success', "Data AP2T survey {$surveyId} disimpan dengan status Belum Bayar.");
        } catch (DaftungException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function reject(Request $request, string $surveyId, RequestSurveyRevisionAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:500'],
        ]);

        try {
            $action->execute($surveyId, (string) $validated['reason'], $user);

            return back()->with('success', "Survey {$surveyId} dikembalikan ke status Perlu Revisi.");
        } catch (DaftungException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function index(): Response
    {
        $daftungs = Daftung::query()->orderByDesc('created_at')->get();
        $allWos = DB::table('work_orders')
            ->orderByDesc('created_at')
            ->get([
                'id', 'no_work_order', 'daftung_id', 'survey_id', 'category', 'vendor',
                'spk_number', 'supervisor', 'supervisor1', 'supervisor2',
                'progress', 'progress_material', 'progress_jasa', 'status',
                'approval_status', 'reservation_status', 'reservation_number',
                'is_hold', 'hold_reason', 'surat_jalan_number', 'sj_verification_status',
                'progress_jasa_locked', 'retur_status', 'vendor_realization_submitted',
                'pengawas_realization_verified',
            ]);

        $items = $daftungs->map(static function (Daftung $d) use ($allWos): array {
            $related = $allWos->filter(
                static fn (object $w): bool => $w->daftung_id === $d->id || ($d->survey_id !== null && $w->survey_id === $d->survey_id)
            )->map(static fn (object $w): array => (array) $w)->values()->all();

            return [
                ...$d->toArray(),
                'woCount' => count($related),
                'workOrders' => $related,
            ];
        })->values()->all();

        return Inertia::render('Modules/Daftung/Pages/Index', [
            'daftungs' => $items,
        ]);
    }

    public function updateReadiness(Request $request, string $daftungId): RedirectResponse
    {
        $daftung = Daftung::query()->findOrFail($daftungId);
        $validated = $request->validate([
            'nidi' => ['required', 'boolean'],
            'slo' => ['required', 'boolean'],
        ]);

        $daftung->nidi = (bool) $validated['nidi'];
        $daftung->slo = (bool) $validated['slo'];
        $daftung->save();

        return back()->with('success', "Kelengkapan NIDI/SLO untuk {$daftung->id} diperbarui.");
    }

    public function destroy(Request $request, string $daftungId, DeleteDaftungAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        try {
            $action->execute($daftungId, $user);

            return back()->with('success', "Data Daftar Tunggu {$daftungId} berhasil dihapus.");
        } catch (DaftungException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }
}

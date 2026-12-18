<?php

declare(strict_types=1);

namespace App\Modules\Survey\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Auth\Models\User;
use App\Modules\MasterData\Contracts\MasterDataReader;
use App\Modules\Survey\Actions\AddSurveyPoleAction;
use App\Modules\Survey\Actions\CreateSurveyAction;
use App\Modules\Survey\Actions\DeleteSurveyAction;
use App\Modules\Survey\Actions\SubmitSurveyToAp2tAction;
use App\Modules\Survey\Actions\UpdateSurveyAction;
use App\Modules\Survey\Exceptions\SurveyException;
use App\Modules\Survey\Http\Requests\StoreSurveyPoleRequest;
use App\Modules\Survey\Http\Requests\StoreSurveyRequest;
use App\Modules\Survey\Models\Survey;
use App\Modules\Survey\Models\SurveyPole;
use App\Modules\Survey\Services\RabCalculatorRegistry;
use App\Modules\Survey\Services\SurveyLockGuard;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

final class SurveyController extends Controller
{
    public function index(
        Request $request,
        MasterDataReader $masterReader,
        RabCalculatorRegistry $rabRegistry,
        SurveyLockGuard $lockGuard,
    ): Response {
        /** @var User $user */
        $user = $request->user();
        $surveys = Survey::query()->with('poles')->orderByDesc('created_at')->get();

        $surveyItems = $surveys->map(static function (Survey $survey) use ($rabRegistry, $lockGuard, $user): array {
            $lock = $lockGuard->check($survey, $user->roleEnum());
            $rab = $rabRegistry->calculateAll($survey);

            return [
                ...$survey->toArray(),
                'lock' => $lock,
                'rab' => $rab,
            ];
        })->values()->all();

        $master = $masterReader->getOverviewPayload();

        return Inertia::render('Modules/Survey/Pages/Index', [
            'surveys' => $surveyItems,
            'ulps' => $master['ulps'],
            'penyulangs' => $master['penyulangs'],
            'constructionRules' => $master['constructionRules'],
        ]);
    }

    public function store(StoreSurveyRequest $request, CreateSurveyAction $action): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        $survey = $action->execute($request->validated(), $user);

        return back()->with('success', "Survey {$survey->id} ({$survey->customer_name}) berhasil disimpan.");
    }

    public function update(
        StoreSurveyRequest $request,
        string $surveyId,
        UpdateSurveyAction $action,
    ): RedirectResponse {
        /** @var User $user */
        $user = $request->user();

        try {
            $survey = $action->execute($surveyId, $request->validated(), $user);

            return back()->with('success', "Survey {$survey->id} berhasil diperbarui.");
        } catch (SurveyException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function destroy(
        Request $request,
        string $surveyId,
        DeleteSurveyAction $action,
    ): RedirectResponse {
        /** @var User $user */
        $user = $request->user();

        try {
            $action->execute($surveyId, $user);

            return back()->with('success', "Survey {$surveyId} berhasil dihapus.");
        } catch (SurveyException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function addPole(
        StoreSurveyPoleRequest $request,
        string $surveyId,
        AddSurveyPoleAction $action,
    ): RedirectResponse {
        /** @var User $user */
        $user = $request->user();

        try {
            $pole = $action->execute($surveyId, $request->validated(), $user);

            return back()->with('success', "Tiang {$pole->id} ditambahkan ke survey {$surveyId}.");
        } catch (SurveyException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }

    public function deletePole(
        Request $request,
        string $surveyId,
        string $poleId,
        SurveyLockGuard $lockGuard,
    ): RedirectResponse {
        /** @var User $user */
        $user = $request->user();
        $survey = Survey::query()->findOrFail($surveyId);
        $lock = $lockGuard->check($survey, $user->roleEnum());
        if (! $lock['editable']) {
            return back()->with('error', "[SRV-001] {$lock['reason']}");
        }

        SurveyPole::query()->where('survey_id', $surveyId)->where('id', $poleId)->delete();

        return back()->with('success', "Tiang {$poleId} dihapus.");
    }

    public function submitToAp2t(
        Request $request,
        string $surveyId,
        SubmitSurveyToAp2tAction $action,
    ): RedirectResponse {
        /** @var User $user */
        $user = $request->user();

        try {
            $action->execute($surveyId, $user);

            return back()->with('success', "Survey {$surveyId} berhasil dikirim ke antrean verifikasi AP2T.");
        } catch (SurveyException $e) {
            return back()->with('error', "[{$e->errorCode}] {$e->getMessage()}");
        }
    }
}

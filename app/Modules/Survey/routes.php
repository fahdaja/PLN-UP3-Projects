<?php

declare(strict_types=1);

use App\Modules\Survey\Http\Controllers\SurveyController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth', 'page.access:survey'])->prefix('survey')->group(function (): void {
    Route::get('/', [SurveyController::class, 'index'])->name('survey.index');
    Route::post('/', [SurveyController::class, 'store'])->name('survey.store');
    Route::put('/{surveyId}', [SurveyController::class, 'update'])->name('survey.update');
    Route::delete('/{surveyId}', [SurveyController::class, 'destroy'])->name('survey.destroy');
    Route::post('/{surveyId}/poles', [SurveyController::class, 'addPole'])->name('survey.poles.store');
    Route::delete('/{surveyId}/poles/{poleId}', [SurveyController::class, 'deletePole'])->name('survey.poles.destroy');
    Route::post('/{surveyId}/submit-ap2t', [SurveyController::class, 'submitToAp2t'])->name('survey.submit-ap2t');
});

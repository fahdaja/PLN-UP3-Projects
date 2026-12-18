<?php

declare(strict_types=1);

use App\Modules\Daftung\Http\Controllers\DaftungController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth'])->group(function (): void {
    Route::middleware('page.access:pradaftung')->prefix('pradaftung')->group(function (): void {
        Route::get('/', [DaftungController::class, 'pradaftung'])->name('pradaftung.index');
        Route::post('/{surveyId}/verify', [DaftungController::class, 'verify'])->name('pradaftung.verify');
        Route::post('/{surveyId}/reject', [DaftungController::class, 'reject'])->name('pradaftung.reject');
    });

    Route::middleware('page.access:daftung')->prefix('daftung')->group(function (): void {
        Route::get('/', [DaftungController::class, 'index'])->name('daftung.index');
        Route::post('/{daftungId}/readiness', [DaftungController::class, 'updateReadiness'])->name('daftung.readiness');
        Route::delete('/{daftungId}', [DaftungController::class, 'destroy'])->name('daftung.destroy');
    });
});

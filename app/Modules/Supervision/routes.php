<?php

declare(strict_types=1);

use App\Modules\Supervision\Http\Controllers\SupervisionController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth', 'page.access:verifikasi-pengawas'])->prefix('verifikasi-pengawas')->group(function (): void {
    Route::get('/', [SupervisionController::class, 'index'])->name('supervision.index');
    Route::post('/sj/{pickupId}/verify', [SupervisionController::class, 'verifySj'])->name('supervision.sj.verify');
    Route::post('/{woId}/closeout', [SupervisionController::class, 'toggleCloseout'])->name('supervision.closeout');
    Route::post('/{woId}/approve-return', [SupervisionController::class, 'approveReturn'])->name('supervision.return.approve');
});

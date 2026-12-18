<?php

declare(strict_types=1);

use App\Modules\Sweeping\Http\Controllers\SweepingController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth', 'page.access:sweeping-material'])->prefix('sweeping-material')->group(function (): void {
    Route::get('/', [SweepingController::class, 'index'])->name('sweeping.index');
    Route::post('/', [SweepingController::class, 'store'])->name('sweeping.store');
    Route::post('/{sweepingId}/verify-pengawas', [SweepingController::class, 'verifyPengawas'])->name('sweeping.verify');
    Route::post('/{sweepingId}/approve-gudang', [SweepingController::class, 'approveGudang'])->name('sweeping.approve');
    Route::post('/{sweepingId}/return-draft', [SweepingController::class, 'returnToDraft'])->name('sweeping.return');
    Route::get('/{sweepingId}/export', [SweepingController::class, 'exportCsv'])->name('sweeping.export');
    Route::delete('/{sweepingId}', [SweepingController::class, 'destroy'])->name('sweeping.destroy');
});

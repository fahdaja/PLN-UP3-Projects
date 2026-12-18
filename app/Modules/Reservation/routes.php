<?php

declare(strict_types=1);

use App\Modules\Reservation\Http\Controllers\ReservationController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth', 'page.access:reservasi-material'])->prefix('reservasi-material')->group(function (): void {
    Route::get('/', [ReservationController::class, 'index'])->name('reservation.index');
    Route::post('/{woId}/reserve', [ReservationController::class, 'reserve'])->name('reservation.reserve');
    Route::post('/{woId}/hold', [ReservationController::class, 'toggleHold'])->name('reservation.hold');
    Route::post('/{woId}/substitute', [ReservationController::class, 'substitute'])->name('reservation.substitute');
});

Route::middleware(['web', 'auth', 'page.access:analisis-material'])->get('/analisis-material', [ReservationController::class, 'analysis'])
    ->name('reservation.analysis');

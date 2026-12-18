<?php

declare(strict_types=1);

use App\Modules\Auth\Http\Controllers\AuthController;
use App\Modules\Auth\Http\Controllers\UserManagementController;
use Illuminate\Support\Facades\Route;

Route::middleware('web')->group(function (): void {
    Route::middleware('guest')->group(function (): void {
        Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
        Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1')->name('login.attempt');
    });

    Route::middleware('auth')->group(function (): void {
        Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
        Route::post('/dev-switch', [AuthController::class, 'devSwitch'])->name('auth.dev-switch');

        Route::middleware('page.access:pengaturan')->prefix('pengaturan')->group(function (): void {
            Route::get('/', [UserManagementController::class, 'index'])->name('settings.index');
            Route::post('/users', [UserManagementController::class, 'store'])->name('settings.users.store');
            Route::put('/users/{userId}', [UserManagementController::class, 'update'])->name('settings.users.update');
            Route::delete('/users/{userId}', [UserManagementController::class, 'destroy'])->name('settings.users.destroy');
            Route::post('/users/{userId}/toggle-status', [UserManagementController::class, 'toggleStatus'])->name('settings.users.toggle');
            Route::post('/my-password', [UserManagementController::class, 'updateMyPassword'])->name('settings.my-password');
            Route::post('/reset-seed', [UserManagementController::class, 'resetSeed'])->name('settings.reset-seed');
        });
    });
});

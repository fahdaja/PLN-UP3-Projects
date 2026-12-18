<?php

declare(strict_types=1);

use App\Modules\Sync\Http\Controllers\SyncController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth'])->prefix('sync')->group(function (): void {
    Route::get('/versions', [SyncController::class, 'versions'])->name('sync.versions');
    Route::post('/', [SyncController::class, 'sync'])->name('sync.push');
});

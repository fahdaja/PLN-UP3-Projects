<?php

declare(strict_types=1);

use App\Modules\Warehouse\Http\Controllers\WarehouseController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth'])->group(function (): void {
    Route::middleware('page.access:stok-gudang')->prefix('stok-gudang')->group(function (): void {
        Route::get('/', [WarehouseController::class, 'stocks'])->name('warehouse.stocks');
        Route::post('/{code}/adjust', [WarehouseController::class, 'adjustStock'])->name('warehouse.stocks.adjust');
    });

    Route::middleware('page.access:mutasi-material')->prefix('mutasi-material')->group(function (): void {
        Route::get('/', [WarehouseController::class, 'mutations'])->name('warehouse.mutations');
        Route::post('/gi/{pickupId}', [WarehouseController::class, 'recordGi'])->name('warehouse.gi.record');
        Route::delete('/pickup/{pickupId}', [WarehouseController::class, 'destroyPickup'])->name('warehouse.pickup.destroy');
        Route::post('/retur/{woId}/accept', [WarehouseController::class, 'acceptReturn'])->name('warehouse.retur.accept');
        Route::post('/retur/{woId}/reject', [WarehouseController::class, 'rejectReturn'])->name('warehouse.retur.reject');
        Route::delete('/retur/{woId}', [WarehouseController::class, 'resetReturn'])->name('warehouse.retur.reset');
    });
});

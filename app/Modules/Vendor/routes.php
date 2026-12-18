<?php

declare(strict_types=1);

use App\Modules\Vendor\Http\Controllers\VendorController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth', 'page.access:vendor-ambil'])->prefix('vendor-ambil')->group(function (): void {
    Route::get('/', [VendorController::class, 'index'])->name('vendor.index');
    Route::post('/{woId}/pickup', [VendorController::class, 'recordPickup'])->name('vendor.pickup');
    Route::post('/{woId}/progress', [VendorController::class, 'submitProgress'])->name('vendor.progress');
    Route::post('/{woId}/return', [VendorController::class, 'submitReturn'])->name('vendor.return');
});

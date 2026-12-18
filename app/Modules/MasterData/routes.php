<?php

declare(strict_types=1);

use App\Modules\MasterData\Http\Controllers\MasterDataController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth', 'page.access:kontrak'])->prefix('master-data')->group(function (): void {
    Route::get('/', [MasterDataController::class, 'index'])->name('master-data.index');
    Route::post('/contracts', [MasterDataController::class, 'storeContract'])->name('master-data.contracts.store');
    Route::put('/contracts/{contractId}', [MasterDataController::class, 'updateContract'])->name('master-data.contracts.update');
    Route::delete('/contracts/{contractId}', [MasterDataController::class, 'destroyContract'])->name('master-data.contracts.destroy');
    Route::post('/material-contracts', [MasterDataController::class, 'storeMaterialContract'])->name('master-data.material-contracts.store');
    Route::put('/material-contracts/{id}', [MasterDataController::class, 'updateMaterialContract'])->name('master-data.material-contracts.update');
    Route::delete('/material-contracts/{id}', [MasterDataController::class, 'destroyMaterialContract'])->name('master-data.material-contracts.destroy');
    Route::post('/vendors', [MasterDataController::class, 'storeVendor'])->name('master-data.vendors.store');
    Route::put('/vendors/{vendorId}', [MasterDataController::class, 'updateVendor'])->name('master-data.vendors.update');
    Route::delete('/vendors/{vendorId}', [MasterDataController::class, 'destroyVendor'])->name('master-data.vendors.destroy');
    Route::post('/supervisors', [MasterDataController::class, 'storeSupervisor'])->name('master-data.supervisors.store');
    Route::put('/supervisors/{supervisorId}', [MasterDataController::class, 'updateSupervisor'])->name('master-data.supervisors.update');
    Route::delete('/supervisors/{supervisorId}', [MasterDataController::class, 'destroySupervisor'])->name('master-data.supervisors.destroy');
    Route::post('/ulps', [MasterDataController::class, 'storeUlp'])->name('master-data.ulps.store');
    Route::put('/ulps/{ulpId}', [MasterDataController::class, 'updateUlp'])->name('master-data.ulps.update');
    Route::delete('/ulps/{ulpId}', [MasterDataController::class, 'destroyUlp'])->name('master-data.ulps.destroy');
    Route::post('/penyulangs', [MasterDataController::class, 'storePenyulang'])->name('master-data.penyulangs.store');
    Route::put('/penyulangs/{penyulangId}', [MasterDataController::class, 'updatePenyulang'])->name('master-data.penyulangs.update');
    Route::delete('/penyulangs/{penyulangId}', [MasterDataController::class, 'destroyPenyulang'])->name('master-data.penyulangs.destroy');
    Route::post('/khs', [MasterDataController::class, 'upsertKhsTariff'])->name('master-data.khs.upsert');
    Route::delete('/khs/{khsId}', [MasterDataController::class, 'destroyKhsTariff'])->name('master-data.khs.destroy');
    Route::post('/construction-rules', [MasterDataController::class, 'upsertConstructionRule'])->name('master-data.construction-rules.upsert');
    Route::delete('/construction-rules/{network}', [MasterDataController::class, 'destroyConstructionRule'])->name('master-data.construction-rules.destroy');
});

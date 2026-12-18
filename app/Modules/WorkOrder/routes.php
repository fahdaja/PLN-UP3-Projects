<?php

declare(strict_types=1);

use App\Modules\WorkOrder\Http\Controllers\WorkOrderController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth'])->group(function (): void {
    Route::middleware('page.access:wo')->prefix('wo')->group(function (): void {
        Route::get('/', [WorkOrderController::class, 'index'])->name('wo.index');
        Route::post('/', [WorkOrderController::class, 'store'])->name('wo.store');
        Route::post('/{woId}/volume', [WorkOrderController::class, 'updateVolume'])->name('wo.volume');
        Route::post('/{woId}/resubmit', [WorkOrderController::class, 'resubmit'])->name('wo.resubmit');
        Route::post('/{woId}/reassign-supervisor', [WorkOrderController::class, 'reassignSupervisor'])->name('wo.reassign');
        Route::delete('/{woId}', [WorkOrderController::class, 'destroy'])->name('wo.destroy');
    });

    Route::middleware('page.access:persetujuan-wo')->prefix('persetujuan-wo')->group(function (): void {
        Route::get('/', [WorkOrderController::class, 'approvalQueue'])->name('wo.approval.index');
        Route::post('/{woId}/approve', [WorkOrderController::class, 'approve'])->name('wo.approval.approve');
        Route::post('/{woId}/reject', [WorkOrderController::class, 'reject'])->name('wo.approval.reject');
    });
});

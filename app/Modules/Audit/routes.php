<?php

declare(strict_types=1);

use App\Modules\Audit\Http\Controllers\AuditController;
use Illuminate\Support\Facades\Route;

Route::middleware(['web', 'auth', 'page.access:audit'])->group(function (): void {
    Route::get('/audit', [AuditController::class, 'index'])->name('audit.index');
});

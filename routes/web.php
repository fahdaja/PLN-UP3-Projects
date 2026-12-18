<?php

declare(strict_types=1);

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    $dbOk = true;
    try {
        DB::select('SELECT 1');
    } catch (Throwable) {
        $dbOk = false;
    }

    return response()->json([
        'status' => $dbOk ? 'ok' : 'degraded',
        'request_id' => request()->attributes->get('request_id'),
        'modules' => [
            'database' => $dbOk ? 'up' : 'down',
            'auth' => 'up',
            'dashboard' => 'up',
            'master_data' => 'up',
        ],
    ], $dbOk ? 200 : 503);
})->name('health');

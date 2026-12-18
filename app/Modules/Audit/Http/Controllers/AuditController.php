<?php

declare(strict_types=1);

namespace App\Modules\Audit\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Audit\Repositories\EloquentAuditRepository;
use Inertia\Inertia;
use Inertia\Response;

final class AuditController extends Controller
{
    public function index(EloquentAuditRepository $repository): Response
    {
        return Inertia::render('Modules/Audit/Pages/Index', [
            'audits' => $repository->latest(150),
        ]);
    }
}

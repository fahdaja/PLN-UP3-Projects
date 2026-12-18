<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Modules\Auth\Contracts\UserReader;
use App\Modules\Auth\DTO\AuthenticatedUserDto;
use App\Modules\Auth\Models\User;
use App\Support\Permissions;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        /** @var User|null $user */
        $user = $request->user();

        $permissions = $user !== null
            ? Permissions::pageAccessMap($user->roleEnum())
            : [];

        $actions = $user !== null
            ? Permissions::actionAccessMap($user->roleEnum())
            : [];

        $devSwitchUsers = [];
        if ($user !== null && app()->environment('local')) {
            /** @var UserReader $userReader */
            $userReader = app(UserReader::class);
            $devSwitchUsers = array_map(
                static fn (AuthenticatedUserDto $dto): array => $dto->toArray(),
                $userReader->listActiveUsers()
            );
        }

        $criticalStocksCount = 0;
        $pendingApprovalsCount = 0;
        $pendingAp2tCount = 0;
        $pendingReservationCount = 0;
        $pendingSupervisionCount = 0;
        $pendingMutationsCount = 0;
        $pendingSweepingCount = 0;
        if ($user !== null) {
            try {
                $criticalStocksCount = DB::table('stocks')
                    ->whereIn('status', ['Kritis', 'Menipis'])
                    ->count();
                $pendingApprovalsCount = DB::table('work_orders')
                    ->where('approval_status', 'PENDING')
                    ->count();
                $pendingAp2tCount = DB::table('surveys')
                    ->where('status', 'Menunggu AP2T')
                    ->count();
                $pendingReservationCount = DB::table('work_orders')
                    ->where('approval_status', 'APPROVED')
                    ->where('reservation_status', 'Belum Reservasi')
                    ->count();
                $pendingSupervisionCount = DB::table('vendor_pickup_transactions')
                    ->where(static function ($q): void {
                        $q->whereNull('status')->orWhere('status', 'MENUNGGU_VERIFIKASI');
                    })
                    ->count()
                    + DB::table('work_orders')->where('retur_status', 'MENUNGGU_PENGAWAS')->count();
                $pendingMutationsCount = DB::table('vendor_pickup_transactions')
                    ->whereNull('gi_number')
                    ->count()
                    + DB::table('work_orders')->where('retur_status', 'MENUNGGU_GUDANG')->count();
                $pendingSweepingCount = DB::table('sweepings')
                    ->whereIn('status', ['DRAFT', 'DIVERIFIKASI_PENGAWAS'])
                    ->count();
            } catch (\Throwable) {
                $criticalStocksCount = 0;
                $pendingApprovalsCount = 0;
                $pendingAp2tCount = 0;
                $pendingReservationCount = 0;
                $pendingSupervisionCount = 0;
                $pendingMutationsCount = 0;
                $pendingSweepingCount = 0;
            }
        }

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user !== null ? AuthenticatedUserDto::fromModel($user)->toArray() : null,
                'permissions' => $permissions,
                'actions' => $actions,
                'isLocal' => app()->environment('local'),
                'devSwitchUsers' => $devSwitchUsers,
            ],
            'badges' => [
                'criticalStocks' => $criticalStocksCount,
                'pendingApprovals' => $pendingApprovalsCount,
                'pendingAp2t' => $pendingAp2tCount,
                'pendingReservation' => $pendingReservationCount,
                'pendingSupervision' => $pendingSupervisionCount,
                'pendingMutations' => $pendingMutationsCount,
                'pendingSweeping' => $pendingSweepingCount,
            ],
            'flash' => [
                'success' => fn (): mixed => $request->session()->get('success'),
                'error' => fn (): mixed => $request->session()->get('error'),
            ],
            'requestId' => (string) $request->attributes->get('request_id', ''),
            'appMeta' => [
                'name' => config('app.name', 'PROMOTOR PLN'),
                'unit' => 'PT PLN (Persero) UP3 Banten Selatan',
                'version' => 'v2.0',
            ],
        ];
    }
}

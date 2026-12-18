<?php

declare(strict_types=1);

namespace App\Modules\Dashboard\Repositories;

use App\Modules\Auth\DTO\AuthenticatedUserDto;
use App\Modules\Dashboard\Contracts\DashboardMetricsReader;
use App\Modules\Dashboard\DTO\DashboardSummaryDto;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;

final class EloquentDashboardMetricsRepository implements DashboardMetricsReader
{
    public function summarizeForUser(AuthenticatedUserDto $user): DashboardSummaryDto
    {
        $woBase = $this->scopedWorkOrderQuery($user);

        $totalSurveys = DB::table('surveys')->count();
        $activeDaftung = DB::table('daftungs')->where('status', '!=', 'Selesai')->count();
        $totalWo = (clone $woBase)->count();
        $pendingApprovalWo = (clone $woBase)->where('approval_status', 'PENDING')->count();
        $activeWoCount = (clone $woBase)->whereNotIn('status', ['Selesai', 'Closeout'])->count();
        $criticalStocksCount = DB::table('stocks')->whereIn('status', ['Kritis', 'Menipis'])->count();

        $stockByCategory = DB::table('stocks')
            ->selectRaw('category, SUM(qty_sisa) as total_sisa, SUM(qty_alokasi) as total_alokasi, COUNT(*) as total_items')
            ->groupBy('category')
            ->orderByDesc('total_items')
            ->limit(7)
            ->get()
            ->map(static fn (object $row): array => [
                'category' => (string) $row->category,
                'sisa' => (float) $row->total_sisa,
                'alokasi' => (float) $row->total_alokasi,
                'items' => (int) $row->total_items,
            ])
            ->values()
            ->all();

        $criticalStocks = DB::table('stocks')
            ->whereIn('status', ['Kritis', 'Menipis'])
            ->orderBy('qty_sisa')
            ->limit(6)
            ->get(['code', 'name', 'category', 'qty_fisik', 'qty_alokasi', 'qty_sisa', 'unit', 'status'])
            ->map(static fn (object $row): array => [
                'code' => (string) $row->code,
                'name' => (string) $row->name,
                'category' => (string) $row->category,
                'qtyFisik' => (float) $row->qty_fisik,
                'qtyAlokasi' => (float) $row->qty_alokasi,
                'qtySisa' => (float) $row->qty_sisa,
                'unit' => (string) $row->unit,
                'status' => (string) $row->status,
            ])
            ->values()
            ->all();

        $activeWorkOrders = (clone $woBase)
            ->orderByDesc('updated_at')
            ->limit(8)
            ->get(['id', 'no_work_order', 'customer_name', 'category', 'vendor', 'progress', 'status', 'approval_status', 'ulp'])
            ->map(static fn (object $row): array => [
                'id' => (string) $row->id,
                'noWorkOrder' => (string) ($row->no_work_order ?? $row->id),
                'customerName' => (string) $row->customer_name,
                'category' => (string) $row->category,
                'vendor' => (string) $row->vendor,
                'progress' => (float) $row->progress,
                'status' => (string) $row->status,
                'approvalStatus' => (string) ($row->approval_status ?? '-'),
                'ulp' => (string) ($row->ulp ?? '-'),
            ])
            ->values()
            ->all();

        $recentAudits = DB::table('audits')
            ->orderByDesc('seq')
            ->limit(6)
            ->get(['seq', 'time', 'user', 'activity', 'object', 'source'])
            ->map(static fn (object $row): array => [
                'seq' => (int) $row->seq,
                'time' => (string) $row->time,
                'user' => (string) $row->user,
                'activity' => (string) $row->activity,
                'object' => (string) $row->object,
                'source' => (string) $row->source,
            ])
            ->values()
            ->all();

        $parameterHealth = [
            'vendorsActive' => DB::table('vendors')->where('status', 'AKTIF')->count(),
            'contractsActive' => DB::table('contracts')->where('status', 'AKTIF')->count(),
            'supervisorsActive' => DB::table('supervisors')->where('status', 'AKTIF')->count(),
            'ulpsActive' => DB::table('ulps')->where('status', 'AKTIF')->count(),
            'penyulangsActive' => DB::table('penyulangs')->where('status', 'AKTIF')->count(),
            'constructionRules' => DB::table('construction_rules')->count(),
            'totalStocks' => DB::table('stocks')->count(),
        ];

        return new DashboardSummaryDto(
            kpis: [
                'totalSurveys' => $totalSurveys,
                'activeDaftung' => $activeDaftung,
                'totalWorkOrders' => $totalWo,
                'pendingApprovalWo' => $pendingApprovalWo,
                'activeWorkOrders' => $activeWoCount,
                'criticalStocks' => $criticalStocksCount,
            ],
            stockChart: $stockByCategory,
            criticalStocks: $criticalStocks,
            activeWorkOrders: $activeWorkOrders,
            recentAudits: $recentAudits,
            parameterHealth: $parameterHealth,
        );
    }

    private function scopedWorkOrderQuery(AuthenticatedUserDto $user): Builder
    {
        $query = DB::table('work_orders');

        if ($user->role === 'Vendor') {
            $vendorName = strtolower(trim((string) $user->vendorName));
            $query->whereRaw('LOWER(vendor) = ?', [$vendorName]);
        } elseif ($user->role === 'Pengawas') {
            $supName = strtolower(trim((string) ($user->supervisorName ?? $user->name)));
            $query->where(static function (Builder $sub) use ($supName): void {
                $sub->whereRaw('LOWER(supervisor) LIKE ?', ["%{$supName}%"])
                    ->orWhereRaw('LOWER(COALESCE(supervisor1, \'\')) LIKE ?', ["%{$supName}%"])
                    ->orWhereRaw('LOWER(COALESCE(supervisor2, \'\')) LIKE ?', ["%{$supName}%"]);
            });
        }

        return $query;
    }
}

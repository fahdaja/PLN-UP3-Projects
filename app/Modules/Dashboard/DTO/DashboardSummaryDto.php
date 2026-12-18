<?php

declare(strict_types=1);

namespace App\Modules\Dashboard\DTO;

final readonly class DashboardSummaryDto
{
    /**
     * @param  array<string, int>  $kpis
     * @param  list<array<string, mixed>>  $stockChart
     * @param  list<array<string, mixed>>  $criticalStocks
     * @param  list<array<string, mixed>>  $activeWorkOrders
     * @param  list<array<string, mixed>>  $recentAudits
     * @param  array<string, mixed>  $parameterHealth
     */
    public function __construct(
        public array $kpis,
        public array $stockChart,
        public array $criticalStocks,
        public array $activeWorkOrders,
        public array $recentAudits,
        public array $parameterHealth,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'kpis' => $this->kpis,
            'stockChart' => $this->stockChart,
            'criticalStocks' => $this->criticalStocks,
            'activeWorkOrders' => $this->activeWorkOrders,
            'recentAudits' => $this->recentAudits,
            'parameterHealth' => $this->parameterHealth,
        ];
    }
}

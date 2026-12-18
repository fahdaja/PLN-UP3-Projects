<?php

declare(strict_types=1);

namespace App\Modules\Survey\Services;

use App\Modules\Survey\Contracts\PackageRabCalculator;
use App\Modules\Survey\Models\Survey;

final class RabCalculatorRegistry
{
    /** @var array<string, PackageRabCalculator> */
    private array $calculators = [];

    /**
     * @param  iterable<PackageRabCalculator>  $calculators
     */
    public function __construct(iterable $calculators)
    {
        foreach ($calculators as $calculator) {
            $this->calculators[$calculator->packageKey()] = $calculator;
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function calculateForPackage(Survey $survey, string $packageKey): array
    {
        $calculator = $this->calculators[$packageKey] ?? null;
        if ($calculator === null) {
            return [
                'paket' => $packageKey,
                'materials' => [],
                'jasa' => [],
                'subtotal_material' => 0.0,
                'subtotal_jasa' => 0.0,
                'total' => 0.0,
            ];
        }

        return $calculator->calculate($survey);
    }

    /**
     * @return array{packages: array<string, array<string, mixed>>, grand_total: float}
     */
    public function calculateAll(Survey $survey): array
    {
        $packages = [];
        $grandTotal = 0.0;

        foreach ($this->calculators as $key => $calculator) {
            $result = $calculator->calculate($survey);
            $packages[$key] = $result;
            $grandTotal += $result['total'];
        }

        return [
            'packages' => $packages,
            'grand_total' => $grandTotal,
        ];
    }
}

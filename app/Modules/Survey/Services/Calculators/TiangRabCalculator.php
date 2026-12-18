<?php

declare(strict_types=1);

namespace App\Modules\Survey\Services\Calculators;

use App\Modules\Survey\Contracts\PackageRabCalculator;
use App\Modules\Survey\Models\Survey;

final class TiangRabCalculator implements PackageRabCalculator
{
    public function packageKey(): string
    {
        return 'Tiang';
    }

    public function calculate(Survey $survey): array
    {
        $newPoles = $survey->poles->filter(
            static fn ($p): bool => strtolower((string) ($p->pole_status ?? 'Baru')) !== 'eksisting'
                && trim((string) ($p->pole_type ?? '')) !== ''
        );

        $tmCount = (float) $newPoles
            ->filter(static fn ($p): bool => strtoupper((string) ($p->network_type ?? 'JTM')) === 'JTM')
            ->sum('qty');
        $trCount = (float) $newPoles
            ->filter(static fn ($p): bool => strtoupper((string) ($p->network_type ?? '')) === 'JTR')
            ->sum('qty');

        $materials = [];
        $jasa = [];

        if ($tmCount > 0) {
            $materials[] = [
                'kode' => 'M-TNG-12-200',
                'material' => 'Tiang Beton Pre-stressed 12 Meter / 200 daN',
                'unit' => 'Batang',
                'qty' => $tmCount,
                'harga_satuan' => 3800000.0,
                'total' => $tmCount * 3800000.0,
            ];
            $jasa[] = [
                'kode' => 'J-TB-01',
                'deskripsi' => 'Langsir, Galian & Pendirian Tiang Beton 12m TM',
                'unit' => 'Batang',
                'qty' => $tmCount,
                'harga_satuan' => 1150000.0,
                'total' => $tmCount * 1150000.0,
            ];
        }

        if ($trCount > 0) {
            $materials[] = [
                'kode' => 'M-TNG-9-200',
                'material' => 'Tiang Beton Pre-stressed 9 Meter / 200 daN',
                'unit' => 'Batang',
                'qty' => $trCount,
                'harga_satuan' => 2900000.0,
                'total' => $trCount * 2900000.0,
            ];
            $jasa[] = [
                'kode' => 'J-TB-02',
                'deskripsi' => 'Langsir, Galian & Pendirian Tiang Beton 9m TR',
                'unit' => 'Batang',
                'qty' => $trCount,
                'harga_satuan' => 850000.0,
                'total' => $trCount * 850000.0,
            ];
        }

        $subMat = array_sum(array_column($materials, 'total'));
        $subJasa = array_sum(array_column($jasa, 'total'));

        return [
            'paket' => $this->packageKey(),
            'materials' => $materials,
            'jasa' => $jasa,
            'subtotal_material' => (float) $subMat,
            'subtotal_jasa' => (float) $subJasa,
            'total' => (float) ($subMat + $subJasa),
        ];
    }
}

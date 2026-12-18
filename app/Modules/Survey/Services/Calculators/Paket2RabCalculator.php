<?php

declare(strict_types=1);

namespace App\Modules\Survey\Services\Calculators;

use App\Modules\Survey\Contracts\PackageRabCalculator;
use App\Modules\Survey\Models\Survey;

final class Paket2RabCalculator implements PackageRabCalculator
{
    public function packageKey(): string
    {
        return 'Paket 2';
    }

    public function calculate(Survey $survey): array
    {
        $trPoles = $survey->poles->filter(
            static fn ($p): bool => strtoupper((string) ($p->network_type ?? '')) === 'JTR'
        );

        $poleCount = (float) $trPoles->sum('qty');
        $conductorMeters = (float) $trPoles->sum(static fn ($p): float => (float) ($p->conductor_length ?? 0));

        $materials = [];
        $jasa = [];

        if ($conductorMeters > 0) {
            $materials[] = [
                'kode' => '3110542',
                'material' => 'CABLE PWR;NFA2X-T;3X70+1X70;0.6/1kV;OH',
                'unit' => 'Meter',
                'qty' => $conductorMeters,
                'harga_satuan' => 45000.0,
                'total' => $conductorMeters * 45000.0,
            ];
            $jasa[] = [
                'kode' => 'J-P2-01',
                'deskripsi' => 'Penarikan & Pemasangan Kabel Pilin SUTR LVTC 3x70+1x70',
                'unit' => 'Meter',
                'qty' => $conductorMeters,
                'harga_satuan' => 16500.0,
                'total' => $conductorMeters * 16500.0,
            ];
        }

        if ($poleCount > 0) {
            $materials[] = [
                'kode' => '3120092',
                'material' => 'CABLE PWR ACC;SUSPENSION ASSY 70mm',
                'unit' => 'Buah',
                'qty' => $poleCount,
                'harga_satuan' => 145000.0,
                'total' => $poleCount * 145000.0,
            ];
            $jasa[] = [
                'kode' => 'J-P2-02',
                'deskripsi' => 'Pemasangan Aksesoris Konstruksi SUTR & Sambungan Rumah',
                'unit' => 'Set',
                'qty' => $poleCount,
                'harga_satuan' => 520000.0,
                'total' => $poleCount * 520000.0,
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

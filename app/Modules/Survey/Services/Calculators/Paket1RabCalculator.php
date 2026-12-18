<?php

declare(strict_types=1);

namespace App\Modules\Survey\Services\Calculators;

use App\Modules\Survey\Contracts\PackageRabCalculator;
use App\Modules\Survey\Models\Survey;

final class Paket1RabCalculator implements PackageRabCalculator
{
    public function packageKey(): string
    {
        return 'Paket 1';
    }

    public function calculate(Survey $survey): array
    {
        $tmPoles = $survey->poles->filter(
            static fn ($p): bool => strtoupper((string) ($p->network_type ?? 'JTM')) === 'JTM'
        );

        $poleCount = (float) $tmPoles->sum('qty');
        $conductorMeters = (float) $tmPoles->sum(static fn ($p): float => (float) ($p->conductor_length ?? 0));
        $hasGardu = ! empty($survey->kapasitas_trafo) || ! empty($survey->tipe_gardu);

        $materials = [];
        $jasa = [];

        if ($conductorMeters > 0) {
            $materials[] = [
                'kode' => '3050084',
                'material' => 'CONDUCTOR;AAAC-S;150mm2;',
                'unit' => 'Meter',
                'qty' => $conductorMeters * 3,
                'harga_satuan' => 48000.0,
                'total' => $conductorMeters * 3 * 48000.0,
            ];
            $jasa[] = [
                'kode' => 'J-P1-01',
                'deskripsi' => 'Penarikan & Pengencangan Konduktor SUTM A3CS 3 Phasa',
                'unit' => 'kms',
                'qty' => round($conductorMeters / 1000, 3),
                'harga_satuan' => 14500000.0,
                'total' => round(($conductorMeters / 1000) * 14500000.0, 0),
            ];
        }

        if ($poleCount > 0) {
            $materials[] = [
                'kode' => '3070151',
                'material' => 'ISOLATOR;PINPOST;PORC;24KV;;12.5kN',
                'unit' => 'Buah',
                'qty' => $poleCount * 3,
                'harga_satuan' => 315000.0,
                'total' => $poleCount * 3 * 315000.0,
            ];
            $materials[] = [
                'kode' => '3041017',
                'material' => 'UNIV ACC;TRAVES TUMPU',
                'unit' => 'Set',
                'qty' => $poleCount,
                'harga_satuan' => 850000.0,
                'total' => $poleCount * 850000.0,
            ];
            $jasa[] = [
                'kode' => 'J-P1-02',
                'deskripsi' => 'Pemasangan Konstruksi SUTM (Traves, Isolator & Aksesoris)',
                'unit' => 'Set',
                'qty' => $poleCount,
                'harga_satuan' => 1250000.0,
                'total' => $poleCount * 1250000.0,
            ];
        }

        if ($hasGardu) {
            $materials[] = [
                'kode' => '1030075',
                'material' => "TRF DIS 20kV/400V {$survey->kapasitas_trafo}",
                'unit' => 'Unit',
                'qty' => 1.0,
                'harga_satuan' => 145000000.0,
                'total' => 145000000.0,
            ];
            $materials[] = [
                'kode' => '3190012',
                'material' => 'CUT OUT;24kV;6-100A;8kA;125kV',
                'unit' => 'Buah',
                'qty' => 3.0,
                'harga_satuan' => 1850000.0,
                'total' => 5550000.0,
            ];
            $jasa[] = [
                'kode' => 'J-P1-03',
                'deskripsi' => 'Pemasangan Gardu Distribusi, Trafo, PHB-TR & Grounding',
                'unit' => 'Set',
                'qty' => 1.0,
                'harga_satuan' => 18500000.0,
                'total' => 18500000.0,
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

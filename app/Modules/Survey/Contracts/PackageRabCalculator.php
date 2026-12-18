<?php

declare(strict_types=1);

namespace App\Modules\Survey\Contracts;

use App\Modules\Survey\Models\Survey;

interface PackageRabCalculator
{
    public function packageKey(): string;

    /**
     * @return array{
     *   paket: string,
     *   materials: list<array{kode: string, material: string, unit: string, qty: float, harga_satuan: float, total: float}>,
     *   jasa: list<array{kode: string, deskripsi: string, unit: string, qty: float, harga_satuan: float, total: float}>,
     *   subtotal_material: float,
     *   subtotal_jasa: float,
     *   total: float
     * }
     */
    public function calculate(Survey $survey): array;
}

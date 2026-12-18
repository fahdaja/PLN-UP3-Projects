<?php

declare(strict_types=1);

namespace App\Modules\Warehouse\Models;

use App\Modules\Warehouse\Exceptions\WarehouseException;
use Illuminate\Database\Eloquent\Model;

/**
 * @property string $code
 * @property string $name
 * @property string $category
 * @property float $qty_fisik
 * @property float|null $qty_sap
 * @property float|null $qty_mrwi
 * @property float $qty_alokasi
 * @property float $qty_sisa
 * @property string $unit
 * @property string $status
 * @property string|null $last_updated_at
 */
class Stock extends Model
{
    protected $table = 'stocks';

    protected $primaryKey = 'code';

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $fillable = [
        'code', 'name', 'category', 'qty_fisik', 'qty_sap', 'qty_mrwi',
        'qty_alokasi', 'qty_sisa', 'unit', 'status', 'last_updated_at', 'sys_idx',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'qty_fisik' => 'float',
            'qty_sap' => 'float',
            'qty_mrwi' => 'float',
            'qty_alokasi' => 'float',
            'qty_sisa' => 'float',
        ];
    }

    public function allocate(float $qty): void
    {
        if ($qty <= 0) {
            return;
        }
        if ($qty > $this->qty_sisa) {
            throw WarehouseException::insufficientStock($this->code, $qty, $this->qty_sisa);
        }

        $this->qty_alokasi += $qty;
        $this->recalculate();
    }

    public function releaseAllocation(float $qty): void
    {
        if ($qty <= 0) {
            return;
        }
        $this->qty_alokasi = max(0.0, $this->qty_alokasi - $qty);
        $this->recalculate();
    }

    public function deductPhysicalOnPickup(float $qty): void
    {
        if ($qty <= 0) {
            return;
        }
        $this->qty_fisik = max(0.0, $this->qty_fisik - $qty);
        $this->qty_alokasi = max(0.0, $this->qty_alokasi - $qty);
        $this->recalculate();
    }

    public function acceptReturn(float $acceptedQty): void
    {
        if ($acceptedQty <= 0) {
            return;
        }
        $this->qty_fisik += $acceptedQty;
        $this->recalculate();
    }

    public function recalculate(): void
    {
        $this->qty_sisa = max(0.0, $this->qty_fisik - $this->qty_alokasi);
        $this->status = match (true) {
            $this->qty_sisa <= 1 => 'Kritis',
            $this->qty_sisa <= 5 => 'Menipis',
            default => 'Aman',
        };
        $this->last_updated_at = now()->format('d M Y H:i');
    }
}

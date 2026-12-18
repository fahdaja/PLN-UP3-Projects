<?php

declare(strict_types=1);

namespace App\Modules\WorkOrder\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WorkOrder extends Model
{
    protected $table = 'work_orders';

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $guarded = [];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'progress' => 'float',
            'progress_material' => 'float',
            'progress_jasa' => 'float',
            'is_hold' => 'boolean',
            'progress_jasa_locked' => 'boolean',
            'milestones' => 'array',
            'rab_custom_overrides' => 'array',
            'material_substitutions' => 'array',
            'surat_jalan_list' => 'array',
            'surat_jalan_photos' => 'array',
            'receipt_photos' => 'array',
            'slip_retur_photos' => 'array',
            'progress_photos' => 'array',
            'pending_jasa_items' => 'array',
            'supervisor_history' => 'array',
        ];
    }

    /**
     * @return HasMany<WoMaterial, $this>
     */
    public function materials(): HasMany
    {
        return $this->hasMany(WoMaterial::class, 'wo_id', 'id')->orderBy('idx');
    }

    /**
     * @return HasMany<WoJasa, $this>
     */
    public function jasaItems(): HasMany
    {
        return $this->hasMany(WoJasa::class, 'wo_id', 'id')->orderBy('idx');
    }
}

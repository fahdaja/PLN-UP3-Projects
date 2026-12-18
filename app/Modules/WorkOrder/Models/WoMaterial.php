<?php

declare(strict_types=1);

namespace App\Modules\WorkOrder\Models;

use Illuminate\Database\Eloquent\Model;

class WoMaterial extends Model
{
    protected $table = 'wo_materials';

    public $timestamps = false;

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $guarded = [];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'qty_reksis' => 'float',
            'qty_allocated' => 'float',
            'qty_reserved' => 'float',
            'qty_taken' => 'float',
            'qty_installed' => 'float',
            'qty_returned' => 'float',
            'qty_returned_accepted' => 'float',
            'harga_satuan' => 'float',
        ];
    }
}

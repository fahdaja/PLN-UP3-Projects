<?php

declare(strict_types=1);

namespace App\Modules\WorkOrder\Models;

use Illuminate\Database\Eloquent\Model;

class WoJasa extends Model
{
    protected $table = 'wo_jasa';

    public $timestamps = false;

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $guarded = [];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'qty_target' => 'float',
            'qty_realisasi' => 'float',
            'harga_satuan' => 'float',
            'bobot_persen' => 'float',
            'progres_persen' => 'float',
        ];
    }
}

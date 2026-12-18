<?php

declare(strict_types=1);

namespace App\Modules\Sweeping\Models;

use Illuminate\Database\Eloquent\Model;

class SweepingItem extends Model
{
    protected $table = 'sweeping_items';

    public $timestamps = false;

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $guarded = [];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'vol_pengambilan' => 'float',
            'vol_terpasang' => 'float',
            'vol_dikembalikan' => 'float',
        ];
    }
}

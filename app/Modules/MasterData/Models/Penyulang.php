<?php

declare(strict_types=1);

namespace App\Modules\MasterData\Models;

use Illuminate\Database\Eloquent\Model;

class Penyulang extends Model
{
    protected $table = 'penyulangs';

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $fillable = [
        'id', 'kode', 'name', 'gardu_induk', 'ulp', 'status', 'sys_idx',
    ];
}

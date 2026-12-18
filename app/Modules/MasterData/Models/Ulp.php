<?php

declare(strict_types=1);

namespace App\Modules\MasterData\Models;

use Illuminate\Database\Eloquent\Model;

class Ulp extends Model
{
    protected $table = 'ulps';

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $fillable = [
        'id', 'code', 'name', 'address', 'manager', 'status', 'sys_idx',
    ];
}

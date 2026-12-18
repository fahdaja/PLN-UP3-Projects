<?php

declare(strict_types=1);

namespace App\Modules\MasterData\Models;

use Illuminate\Database\Eloquent\Model;

class Vendor extends Model
{
    protected $table = 'vendors';

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $fillable = [
        'id', 'name', 'director', 'address', 'npwp', 'phone', 'email',
        'jenis_pekerjaan', 'valid_from', 'valid_to', 'status', 'bank_account', 'paket_type', 'sys_idx',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'jenis_pekerjaan' => 'array',
        ];
    }
}

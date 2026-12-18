<?php

declare(strict_types=1);

namespace App\Modules\MasterData\Models;

use Illuminate\Database\Eloquent\Model;

class ConstructionRule extends Model
{
    protected $table = 'construction_rules';

    protected $primaryKey = 'network';

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $fillable = [
        'network', 'tiang_label', 'konstruksi_label', 'conductor_label', 'tiang_list', 'konstruksi_list',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'tiang_list' => 'array',
            'konstruksi_list' => 'array',
        ];
    }
}

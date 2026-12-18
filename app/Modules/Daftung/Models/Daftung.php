<?php

declare(strict_types=1);

namespace App\Modules\Daftung\Models;

use Illuminate\Database\Eloquent\Model;

class Daftung extends Model
{
    protected $table = 'daftungs';

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $fillable = [
        'id', 'idpel', 'customer_name', 'source', 'wo_issued', 'nidi', 'slo',
        'status', 'survey_id', 'rejection_reason', 'daya', 'tarif', 'ulp', 'location', 'sys_idx',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'nidi' => 'boolean',
            'slo' => 'boolean',
        ];
    }
}

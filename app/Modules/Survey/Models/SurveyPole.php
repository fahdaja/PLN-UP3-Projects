<?php

declare(strict_types=1);

namespace App\Modules\Survey\Models;

use Illuminate\Database\Eloquent\Model;

class SurveyPole extends Model
{
    protected $table = 'survey_poles';

    public $timestamps = false;

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $fillable = [
        'survey_id', 'id', 'idx', 'name', 'std', 'network_type', 'pole_status', 'pole_type',
        'tm_construction', 'tr_construction', 'a3cs', 'lv_twisted', 'conductor_length',
        'qty', 'coord_str', 'lat', 'lng', 'note', 'photo', 'material_overrides',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'conductor_length' => 'float',
            'lat' => 'float',
            'lng' => 'float',
            'qty' => 'integer',
            'material_overrides' => 'array',
        ];
    }
}

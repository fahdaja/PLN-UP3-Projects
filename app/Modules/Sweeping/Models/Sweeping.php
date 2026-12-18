<?php

declare(strict_types=1);

namespace App\Modules\Sweeping\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Sweeping extends Model
{
    protected $table = 'sweepings';

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $guarded = [];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'wo_ids' => 'array',
        ];
    }

    /**
     * @return HasMany<SweepingItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(SweepingItem::class, 'sweeping_id', 'id')->orderBy('idx');
    }
}

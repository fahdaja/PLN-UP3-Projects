<?php

declare(strict_types=1);

namespace App\Modules\MasterData\Models;

use Illuminate\Database\Eloquent\Model;

class MaterialContractItem extends Model
{
    protected $table = 'material_contract_items';

    public $timestamps = false;

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $fillable = [
        'kontrak_id', 'id', 'idx', 'kode', 'deskripsi', 'satuan',
        'volume', 'harga_satuan', 'total_harga', 'keterangan',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'volume' => 'float',
            'harga_satuan' => 'float',
            'total_harga' => 'float',
        ];
    }
}

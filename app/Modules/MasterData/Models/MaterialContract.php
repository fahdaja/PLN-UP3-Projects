<?php

declare(strict_types=1);

namespace App\Modules\MasterData\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MaterialContract extends Model
{
    protected $table = 'material_contracts';

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $fillable = [
        'id', 'nota_dinas', 'tanggal_nota_dinas', 'judul_pengadaan', 'nilai_rab_nodin',
        'nomor_spk', 'nama_vendor', 'nilai_spk', 'valid_from', 'valid_to', 'status', 'keterangan', 'sys_idx',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'nilai_rab_nodin' => 'float',
            'nilai_spk' => 'float',
        ];
    }

    /**
     * @return HasMany<MaterialContractItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(MaterialContractItem::class, 'kontrak_id', 'id')->orderBy('idx');
    }
}

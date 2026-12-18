<?php

declare(strict_types=1);

namespace App\Modules\MasterData\Models;

use Illuminate\Database\Eloquent\Model;

class Contract extends Model
{
    protected $table = 'contracts';

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $fillable = [
        'id', 'spk_number', 'title', 'vendor_id', 'vendor_name', 'jenis_pekerjaan',
        'tipe_pengadaan', 'nilai_kontrak', 'total_pagu', 'used_pagu', 'sisa_pagu',
        'valid_from', 'valid_to', 'nomor_amandemen', 'amandemen_waktu',
        'supervisor_id', 'supervisor_name', 'supervisor_role', 'status', 'created_at_label',
        'paket_type', 'sys_idx',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'nilai_kontrak' => 'float',
            'total_pagu' => 'float',
            'used_pagu' => 'float',
            'sisa_pagu' => 'float',
        ];
    }
}

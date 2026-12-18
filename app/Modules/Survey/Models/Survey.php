<?php

declare(strict_types=1);

namespace App\Modules\Survey\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Survey extends Model
{
    protected $table = 'surveys';

    public $incrementing = false;

    protected $keyType = 'string';

    /** @var list<string> */
    protected $fillable = [
        'id', 'customer_name', 'nama_dasar', 'jumlah_unit', 'daya_per_unit', 'idpel',
        'job_type', 'status', 'created_at_label', 'location', 'address', 'latitude', 'longitude',
        'coord_str', 'kampung', 'desa', 'kecamatan', 'kabupaten', 'officer_name',
        'daya_lama', 'tarif_lama', 'daya_baru', 'tarif_baru', 'daya', 'tarif',
        'gardu_induk', 'penyulang', 'gardu', 'ulp', 'perluasan_jtm', 'tipe_pembangunan_gardu',
        'tipe_gardu', 'kapasitas_trafo', 'jumlah_kabel_naik', 'perluasan_jtr',
        'trafo_lama', 'trafo_baru', 'jenis_pekerjaan_gardu', 'jumlah_kubikel_lbs',
        'payment_status', 'payment_date', 'nidi', 'slo', 'revisi_reason',
        'revisi_requested_at', 'revisi_requested_by', 'is_offline_draft',
        'location_photos', 'rab_custom_overrides', 'sys_idx',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'nidi' => 'boolean',
            'slo' => 'boolean',
            'is_offline_draft' => 'boolean',
            'location_photos' => 'array',
            'rab_custom_overrides' => 'array',
        ];
    }

    /**
     * @return HasMany<SurveyPole, $this>
     */
    public function poles(): HasMany
    {
        return $this->hasMany(SurveyPole::class, 'survey_id', 'id')->orderBy('idx');
    }
}

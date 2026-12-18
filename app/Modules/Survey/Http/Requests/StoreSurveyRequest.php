<?php

declare(strict_types=1);

namespace App\Modules\Survey\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreSurveyRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return [
            'customer_name' => ['required', 'string', 'max:200'],
            'nama_dasar' => ['nullable', 'string', 'max:200'],
            'jumlah_unit' => ['nullable', 'integer', 'min:1'],
            'daya_per_unit' => ['nullable', 'string', 'max:50'],
            'idpel' => ['nullable', 'string', 'max:50'],
            'job_type' => ['required', 'string', 'max:100'],
            'officer_name' => ['nullable', 'string', 'max:150'],

            'daya_lama' => ['nullable', 'string', 'max:50'],
            'tarif_lama' => ['nullable', 'string', 'max:50'],
            'daya_baru' => ['nullable', 'string', 'max:50'],
            'tarif_baru' => ['nullable', 'string', 'max:50'],
            'daya' => ['nullable', 'string', 'max:50'],
            'tarif' => ['nullable', 'string', 'max:50'],

            'kampung' => ['nullable', 'string', 'max:120'],
            'desa' => ['nullable', 'string', 'max:120'],
            'kecamatan' => ['nullable', 'string', 'max:120'],
            'kabupaten' => ['nullable', 'string', 'max:120'],
            'location' => ['required', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:500'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],

            'gardu_induk' => ['nullable', 'string', 'max:150'],
            'penyulang' => ['nullable', 'string', 'max:150'],
            'gardu' => ['nullable', 'string', 'max:150'],
            'ulp' => ['nullable', 'string', 'max:150'],
            'perluasan_jtm' => ['nullable', 'string', 'max:30'],
            'tipe_gardu' => ['nullable', 'string', 'max:80'],
            'kapasitas_trafo' => ['nullable', 'string', 'max:50'],
            'jumlah_kabel_naik' => ['nullable', 'string', 'max:30'],
            'perluasan_jtr' => ['nullable', 'string', 'max:30'],
            'trafo_lama' => ['nullable', 'string', 'max:50'],
            'trafo_baru' => ['nullable', 'string', 'max:50'],
            'jenis_pekerjaan_gardu' => ['nullable', 'string', 'max:100'],
            'jumlah_kubikel_lbs' => ['nullable', 'string', 'max:30'],

            'location_photos' => ['nullable', 'array'],
            'location_photos.*' => ['string'],
            'is_offline_draft' => ['nullable', 'boolean'],
            'submit_ap2t' => ['nullable', 'boolean'],

            'poles' => ['nullable', 'array'],
            'poles.*.id' => ['nullable', 'string', 'max:64'],
            'poles.*.name' => ['nullable', 'string', 'max:120'],
            'poles.*.network_type' => ['required', 'string', 'in:JTM,JTR'],
            'poles.*.pole_status' => ['nullable', 'string', 'max:40'],
            'poles.*.pole_type' => ['nullable', 'string', 'max:50'],
            'poles.*.std' => ['required', 'string', 'max:100'],
            'poles.*.tm_construction' => ['nullable', 'string', 'max:100'],
            'poles.*.tr_construction' => ['nullable', 'string', 'max:100'],
            'poles.*.a3cs' => ['nullable', 'string', 'max:60'],
            'poles.*.lv_twisted' => ['nullable', 'string', 'max:60'],
            'poles.*.conductor_length' => ['nullable', 'numeric', 'min:0'],
            'poles.*.qty' => ['nullable', 'integer', 'min:1'],
            'poles.*.lat' => ['nullable', 'numeric', 'between:-90,90'],
            'poles.*.lng' => ['nullable', 'numeric', 'between:-180,180'],
            'poles.*.note' => ['nullable', 'string', 'max:500'],
        ];
    }
}

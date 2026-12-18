<?php

declare(strict_types=1);

namespace App\Modules\MasterData\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreContractRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'spk_number' => ['required', 'string', 'max:150'],
            'title' => ['required', 'string', 'max:255'],
            'vendor_id' => ['required', 'string', 'exists:vendors,id'],
            'jenis_pekerjaan' => ['required', 'string', 'max:60'],
            'tipe_pengadaan' => ['required', 'string', 'max:60'],
            'total_pagu' => ['required', 'numeric', 'min:0'],
            'valid_from' => ['required', 'string', 'max:40'],
            'valid_to' => ['required', 'string', 'max:40'],
            'supervisor_name' => ['nullable', 'string', 'max:150'],
            'paket_type' => ['nullable', 'string', 'max:30'],
        ];
    }
}

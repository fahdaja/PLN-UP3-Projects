<?php

declare(strict_types=1);

namespace App\Modules\Survey\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

final class StoreSurveyPoleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return [
            'name' => ['nullable', 'string', 'max:120'],
            'network_type' => ['required', 'string', 'in:JTM,JTR'],
            'pole_type' => ['required', 'string', 'max:50'],
            'std' => ['required', 'string', 'max:100'],
            'conductor_length' => ['required', 'numeric', 'min:0'],
            'qty' => ['required', 'integer', 'min:1'],
            'lat' => ['nullable', 'numeric', 'between:-90,90'],
            'lng' => ['nullable', 'numeric', 'between:-180,180'],
            'note' => ['nullable', 'string', 'max:500'],
        ];
    }
}

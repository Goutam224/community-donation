<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateHouseholdRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $householdId = $this->route('id');

        return [
            'house_number' => [
                'sometimes',
                'nullable',
                'string',
                'max:100',
            ],

            'name' => [
                'sometimes',
                'string',
                'max:255',
            ],

            'mobile' => [
                'sometimes',
                'string',
                'max:20',
                Rule::unique('households', 'mobile')
                    ->where(function ($query) {
                        return $query->where(
                            'organization_id',
                            $this->user()->organization_id
                        );
                    })
                    ->ignore($householdId)
                    ->withoutTrashed(),
            ],

            'alternate_mobile' => [
                'sometimes',
                'nullable',
                'string',
                'max:20',
            ],

            'address' => [
                'sometimes',
                'nullable',
                'string',
            ],

            'area' => [
                'sometimes',
                'nullable',
                'string',
                'max:255',
            ],

            'city' => [
                'sometimes',
                'nullable',
                'string',
                'max:255',
            ],

            'state' => [
                'sometimes',
                'nullable',
                'string',
                'max:255',
            ],

            'pincode' => [
                'sometimes',
                'nullable',
                'string',
                'max:10',
            ],

            'notes' => [
                'sometimes',
                'nullable',
                'string',
            ],

            'status' => [
                'sometimes',
                'in:active,inactive',
            ],
        ];
    }
}
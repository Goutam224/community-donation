<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateHouseholdRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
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
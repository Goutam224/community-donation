<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDonationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'household_id' => [
                'nullable',
                'integer',
                'exists:households,id',
            ],

            'create_new_household' => [
                'nullable',
                'boolean',
            ],

            'mobile' => [
                'nullable',
                'string',
                'max:20',
            ],

'name' => [
    'required',
    'string',
    'max:255',
],

            'event_id' => [
                'required',
                'integer',
                'exists:events,id',
            ],

            'amount' => [
                'nullable',
                'numeric',
                'min:1',
                'max:9999999999.99',
            ],

            'pledged_amount' => [
                'nullable',
                'numeric',
                'min:1',
                'max:9999999999.99',
            ],

            'paid_amount' => [
                'nullable',
                'numeric',
                'min:0',
                'max:9999999999.99',
            ],

            'is_unpaid' => [
                'nullable',
                'boolean',
            ],

            'payment_status' => [
                'nullable',
                Rule::in(['paid', 'partially_paid', 'unpaid']),
            ],

            'payment_method' => [
                'nullable',
                Rule::in([
                    'cash',
                    'upi',
                    'bank_transfer',
                    'other',
                ]),
            ],

            'reference_number' => [
                'nullable',
                'string',
                'max:100',
            ],

            'address' => [
                'nullable',
                'string',
                'max:500',
            ],

            'donated_at' => [
                'nullable',
                'date',
            ],

            'notes' => [
                'nullable',
                'string',
            ],
        ];
    }
}
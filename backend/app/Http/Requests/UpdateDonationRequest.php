<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateDonationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'household_id' => [
                'sometimes',
                'integer',
                'exists:households,id',
            ],

            'event_id' => [
                'sometimes',
                'integer',
                'exists:events,id',
            ],

            'amount' => [
                'sometimes',
                'numeric',
                'min:1',
                'max:9999999999.99',
            ],

            'pledged_amount' => [
                'sometimes',
                'numeric',
                'min:1',
                'max:9999999999.99',
            ],

            'paid_amount' => [
                'sometimes',
                'numeric',
                'min:0',
                'max:9999999999.99',
            ],

            'payment_status' => [
                'sometimes',
                Rule::in(['paid', 'partially_paid', 'unpaid']),
            ],

            'payment_method' => [
                'sometimes',
                Rule::in([
                    'cash',
                    'upi',
                    'bank_transfer',
                    'other',
                ]),
            ],

            'donated_at' => [
                'sometimes',
                'nullable',
                'date',
            ],

            'notes' => [
                'sometimes',
                'nullable',
                'string',
            ],
        ];
    }
}
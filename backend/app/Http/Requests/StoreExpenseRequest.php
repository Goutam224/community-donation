<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreExpenseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'event_id' => [
                'required',
                'integer',
                'exists:events,id',
            ],

            'category' => [
                'required',
                'string',
                'max:100',
            ],

            'vendor_name' => [
                'nullable',
                'string',
                'max:150',
            ],

            'description' => [
                'nullable',
                'string',
                'max:255',
            ],

            'total_amount' => [
                'nullable',
                'numeric',
                'min:0.01',
                'max:9999999999.99',
            ],

            'paid_amount' => [
                'nullable',
                'numeric',
                'min:0',
                'max:9999999999.99',
            ],

            'amount' => [
                'nullable',
                'numeric',
                'min:0',
                'max:9999999999.99',
            ],

            'payment_method' => [
                'required',
                Rule::in([
                    'cash',
                    'upi',
                    'bank_transfer',
                    'other',
                ]),
            ],

            'expense_date' => [
                'nullable',
                'date',
            ],

            'reference_number' => [
                'nullable',
                'string',
                'max:100',
            ],

            'notes' => [
                'nullable',
                'string',
            ],

            'receipt_images' => [
                'nullable',
                'array',
            ],

            'receipt_images.*' => [
                'nullable',
                'file',
                'mimes:jpeg,png,jpg,webp,pdf',
                'max:5120',
            ],

            'receipt_image' => [
                'nullable',
                'file',
                'mimes:jpeg,png,jpg,webp,pdf',
                'max:5120',
            ],
        ];
    }
}

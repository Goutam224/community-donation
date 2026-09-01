<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateExpenseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'event_id' => [
                'sometimes',
                'integer',
                'exists:events,id',
            ],

            'category' => [
                'sometimes',
                'string',
                'max:100',
            ],

            'vendor_name' => [
                'sometimes',
                'nullable',
                'string',
                'max:150',
            ],

            'description' => [
                'sometimes',
                'nullable',
                'string',
                'max:255',
            ],

            'total_amount' => [
                'sometimes',
                'nullable',
                'numeric',
                'min:0.01',
                'max:9999999999.99',
            ],

            'paid_amount' => [
                'sometimes',
                'nullable',
                'numeric',
                'min:0',
                'max:9999999999.99',
            ],

            'amount' => [
                'sometimes',
                'nullable',
                'numeric',
                'min:0',
                'max:9999999999.99',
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

            'payment_status' => [
                'sometimes',
                Rule::in([
                    'unpaid',
                    'partially_paid',
                    'fully_paid',
                ]),
            ],

            'expense_date' => [
                'sometimes',
                'nullable',
                'date',
            ],

            'reference_number' => [
                'sometimes',
                'nullable',
                'string',
                'max:100',
            ],

            'notes' => [
                'sometimes',
                'nullable',
                'string',
            ],

            'sync_receipt_images' => [
                'sometimes',
                'nullable',
            ],

            'existing_receipt_images' => [
                'sometimes',
                'nullable',
                'array',
            ],

            'existing_receipt_images.*' => [
                'nullable',
                'string',
            ],

            'receipt_images' => [
                'sometimes',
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
                'sometimes',
                'nullable',
                'file',
                'mimes:jpeg,png,jpg,webp,pdf',
                'max:5120',
            ],
        ];
    }
}

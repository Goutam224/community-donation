<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\DonationReceiptPdfService;
use Illuminate\Http\Request;

class DonationReceiptPdfController extends Controller
{
    public function __construct(
        private DonationReceiptPdfService $service
    ) {
    }

    public function show(
        Request $request,
        int $donationId
    ) {
        $pdf = $this->service->generate(
            $request->user()->organization_id,
            $donationId
        );

        return $pdf->download(
            "receipt-{$donationId}.pdf"
        );
    }
}
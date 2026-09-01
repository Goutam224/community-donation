<?php

namespace App\Services;

use App\Models\Donation;
use Barryvdh\DomPDF\Facade\Pdf;

class DonationReceiptPdfService
{
    public function generate(int $organizationId, int $donationId)
    {
        $donation = Donation::with([
            'household',
            'event',
            'collector',
            'organization',
        ])
        ->where('organization_id', $organizationId)
        ->findOrFail($donationId);

        $pdf = Pdf::loadView(
            'pdf.receipt',
            [
                'donation' => $donation,
            ]
        );

        return $pdf;
    }
}
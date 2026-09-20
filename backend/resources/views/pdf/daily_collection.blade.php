<!DOCTYPE html>
<html>
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <title>Daily Collection Statement - {{ $filters['date_from'] ?? date('Y-m-d') }}</title>
    <style>
        @page {
            margin: 15mm 12mm 15mm 12mm;
            size: A4 portrait;
        }
        body {
            font-family: 'DejaVu Sans', sans-serif;
            color: #1e293b;
            font-size: 10px;
            line-height: 1.35;
            margin: 0;
            padding: 0;
            background: #ffffff;
        }
        .header-box {
            text-align: center;
            border-bottom: 2px solid #e2e8f0;
            padding-bottom: 10px;
            margin-bottom: 12px;
        }
        .org-name {
            font-size: 18px;
            font-weight: bold;
            color: #c2410c;
            letter-spacing: 0.5px;
            margin-bottom: 2px;
            text-transform: uppercase;
        }
        .org-details {
            font-size: 9px;
            color: #64748b;
            margin-bottom: 6px;
        }
        .statement-title {
            display: inline-block;
            background-color: #ffedd5;
            color: #9a3412;
            border: 1px solid #fdba74;
            padding: 3px 14px;
            font-size: 11px;
            font-weight: bold;
            border-radius: 4px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .meta-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 10px;
            font-size: 9.5px;
        }
        .meta-table td {
            padding: 2px 4px;
            border: none;
        }
        .summary-grid {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 14px;
        }
        .summary-box {
            width: 25%;
            padding: 7px 10px;
            border: 1px solid #cbd5e1;
            background: #f8fafc;
            text-align: center;
        }
        .summary-box.primary {
            background-color: #fff7ed;
            border-color: #ea580c;
        }
        .summary-box.success {
            background-color: #f0fdf4;
            border-color: #16a34a;
        }
        .summary-box.info {
            background-color: #f0f9ff;
            border-color: #0284c7;
        }
        .summary-label {
            font-size: 8.5px;
            font-weight: bold;
            text-transform: uppercase;
            color: #64748b;
            margin-bottom: 3px;
        }
        .summary-val {
            font-size: 14px;
            font-weight: bold;
            color: #0f172a;
        }
        .summary-sub {
            font-size: 8px;
            color: #64748b;
            margin-top: 1px;
        }
        table.data-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 14px;
        }
        table.data-table th {
            background-color: #f1f5f9;
            color: #334155;
            font-weight: bold;
            font-size: 8.5px;
            text-transform: uppercase;
            padding: 6px 5px;
            border: 1px solid #cbd5e1;
            text-align: left;
        }
        table.data-table td {
            padding: 5px 5px;
            border: 1px solid #e2e8f0;
            font-size: 9px;
            vertical-align: middle;
        }
        table.data-table tr:nth-child(even) {
            background-color: #fafafa;
        }
        .text-right {
            text-align: right;
        }
        .text-center {
            text-align: center;
        }
        .badge {
            display: inline-block;
            padding: 1px 5px;
            border-radius: 3px;
            font-size: 7.5px;
            font-weight: bold;
            text-transform: uppercase;
        }
        .badge-cash {
            background-color: #dcfce7;
            color: #15803d;
            border: 0.5px solid #86efac;
        }
        .badge-online {
            background-color: #e0f2fe;
            color: #0369a1;
            border: 0.5px solid #7dd3fc;
        }
        .total-row td {
            font-weight: bold;
            font-size: 10px;
            background-color: #f8fafc;
            border-top: 2px solid #94a3b8;
        }
        .footer-signatures {
            width: 100%;
            margin-top: 25px;
            border-collapse: collapse;
        }
        .footer-signatures td {
            width: 33.33%;
            text-align: center;
            vertical-align: bottom;
            border: none;
            padding-top: 35px;
        }
        .sign-line {
            border-top: 1px dashed #94a3b8;
            margin: 0 15px;
            padding-top: 4px;
            font-size: 8.5px;
            color: #475569;
            font-weight: bold;
        }
    </style>
</head>
<body>

    <!-- Organization & Statement Header -->
    <div class="header-box">
        <div class="org-name">{{ $organization->name ?? 'Community Donation' }}</div>
        @if(!empty($organization->address) || !empty($organization->phone))
            <div class="org-details">
                {{ $organization->address ?? '' }} 
                @if(!empty($organization->phone)) • Contact: {{ $organization->phone }} @endif
            </div>
        @endif
        <div class="statement-title">Daily Donation Collection Statement</div>
    </div>

    <!-- Metadata / Date Information -->
    <table class="meta-table">
        <tr>
            <td style="width: 50%;">
                <strong>Statement Period:</strong> 
                @if(($filters['date_from'] ?? '') === ($filters['date_to'] ?? ''))
                    {{ date('d M Y (l)', strtotime($filters['date_from'] ?? date('Y-m-d'))) }}
                @else
                    {{ date('d M Y', strtotime($filters['date_from'] ?? date('Y-m-d'))) }} to {{ date('d M Y', strtotime($filters['date_to'] ?? date('Y-m-d'))) }}
                @endif
            </td>
            <td style="width: 50%; text-align: right;">
                <strong>Generated On:</strong> {{ date('d M Y, h:i A') }}
            </td>
        </tr>
    </table>

    <!-- Top Financial Summary Grid -->
    <table class="summary-grid">
        <tr>
            <td class="summary-box primary">
                <div class="summary-label">Total Collection</div>
                <div class="summary-val" style="color: #c2410c;">₹{{ number_format($summary['total_amount'] ?? 0, 2) }}</div>
                <div class="summary-sub">{{ $summary['total_receipts'] ?? 0 }} Receipts</div>
            </td>
            <td class="summary-box success">
                <div class="summary-label">Cash Collected</div>
                <div class="summary-val" style="color: #15803d;">₹{{ number_format($summary['cash_amount'] ?? 0, 2) }}</div>
                <div class="summary-sub">Handed Over: ₹{{ number_format($summary['total_cash_handed_over'] ?? 0, 2) }}</div>
            </td>
            <td class="summary-box info">
                <div class="summary-label">Online (UPI / Bank)</div>
                <div class="summary-val" style="color: #0369a1;">₹{{ number_format($summary['online_amount'] ?? 0, 2) }}</div>
                <div class="summary-sub">UPI: ₹{{ number_format($summary['upi_amount'] ?? 0, 2) }}</div>
            </td>
            <td class="summary-box">
                <div class="summary-label">Cash in Hand (Due)</div>
                <div class="summary-val" style="color: #b45309;">₹{{ number_format($summary['total_cash_in_hand'] ?? 0, 2) }}</div>
                <div class="summary-sub">{{ $summary['collectors_count'] ?? 0 }} Collectors</div>
            </td>
        </tr>
    </table>

    <!-- Detailed Chronological Donor Collection Table (DESC - Latest on Top) -->
    <div style="font-size: 9.5px; font-weight: bold; margin-bottom: 5px; color: #334155;">
        Donor Collection Entries (Chronological - Latest First):
    </div>

    <table class="data-table">
        <thead>
            <tr>
                <th style="width: 4%;" class="text-center">#</th>
                <th style="width: 11%;">Time / Date</th>
                <th style="width: 12%;">Receipt #</th>
                <th style="width: 25%;">Donor Name & Details</th>
                <th style="width: 16%;">Event</th>
                <th style="width: 10%;" class="text-center">Mode</th>
                <th style="width: 11%;" class="text-right">Amount</th>
                <th style="width: 11%;">Collector</th>
            </tr>
        </thead>
        <tbody>
            @forelse($donations as $idx => $d)
                <tr>
                    <td class="text-center" style="color: #64748b;">{{ $idx + 1 }}</td>
                    <td>
                        {{ !empty($d['payment_date']) ? date('h:i A', strtotime($d['payment_date'])) : '—' }}
                        @if(($filters['date_from'] ?? '') !== ($filters['date_to'] ?? ''))
                            <br><span style="font-size: 7.5px; color: #64748b;">{{ date('d-m-Y', strtotime($d['payment_date'])) }}</span>
                        @endif
                    </td>
                    <td><strong>{{ $d['receipt_number'] }}</strong></td>
                    <td>
                        <strong>{{ $d['donor_name'] }}</strong>
                        @if(!empty($d['donor_mobile']) || !empty($d['donor_address']))
                            <div style="font-size: 7.5px; color: #64748b;">
                                {{ implode(' • ', array_filter([$d['donor_mobile'], $d['donor_address']])) }}
                            </div>
                        @endif
                    </td>
                    <td>{{ $d['event_name'] ?? '—' }}</td>
                    <td class="text-center">
                        @if(($d['payment_method'] ?? '') === 'cash')
                            <span class="badge badge-cash">CASH</span>
                        @else
                            <span class="badge badge-online">{{ strtoupper($d['payment_method'] ?? 'ONLINE') }}</span>
                        @endif
                    </td>
                    <td class="text-right">
                        <strong>₹{{ number_format($d['amount'] ?? 0, 2) }}</strong>
                    </td>
                    <td>{{ $d['collector_name'] ?? 'Counter' }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="8" class="text-center" style="padding: 16px; color: #94a3b8;">
                        No donation collections recorded for this period.
                    </td>
                </tr>
            @endforelse
        </tbody>
        <tfoot>
            <tr class="total-row">
                <td colspan="6" class="text-right" style="padding-right: 8px;">
                    GRAND TOTAL COLLECTION:
                </td>
                <td class="text-right" style="color: #c2410c;">
                    ₹{{ number_format($summary['total_amount'] ?? 0, 2) }}
                </td>
                <td></td>
            </tr>
        </tfoot>
    </table>

    <!-- Collector Wise Breakdown Table (if multiple collectors) -->
    @if(count($collectors) > 1)
        <div style="font-size: 9px; font-weight: bold; margin-bottom: 4px; margin-top: 10px; color: #334155;">
            Collector-Wise Summary Breakdown:
        </div>
        <table class="data-table" style="margin-bottom: 8px;">
            <thead>
                <tr>
                    <th style="width: 30%;">Collector Name</th>
                    <th style="width: 15%;" class="text-center">Slips Count</th>
                    <th style="width: 18%;" class="text-right">Cash Collected</th>
                    <th style="width: 18%;" class="text-right">Handed Over</th>
                    <th style="width: 19%;" class="text-right">Total Amount</th>
                </tr>
            </thead>
            <tbody>
                @foreach($collectors as $c)
                    <tr>
                        <td><strong>{{ $c['collector_name'] ?? 'Counter' }}</strong></td>
                        <td class="text-center">{{ $c['receipts_count'] ?? 0 }}</td>
                        <td class="text-right">₹{{ number_format($c['cash_amount'] ?? 0, 2) }}</td>
                        <td class="text-right">₹{{ number_format($c['total_cash_handed_over'] ?? 0, 2) }}</td>
                        <td class="text-right"><strong>₹{{ number_format($c['total_amount'] ?? 0, 2) }}</strong></td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    @endif

    <!-- Signatures -->
    <table class="footer-signatures">
        <tr>
            <td>
                <div class="sign-line">Prepared By (Counter)</div>
            </td>
            <td>
                <div class="sign-line">Verified By (Treasurer)</div>
            </td>
            <td>
                <div class="sign-line">President / Secretary</div>
            </td>
        </tr>
    </table>

</body>
</html>


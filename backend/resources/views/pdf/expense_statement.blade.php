<!DOCTYPE html>
<html>
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <title>Expense & Vendor Disbursement Statement - {{ date('d-m-Y') }}</title>
    <style>
        @page {
            margin: 14mm 12mm 14mm 12mm;
            size: A4 portrait;
        }
        body {
            font-family: 'DejaVu Sans', sans-serif;
            color: #1e293b;
            font-size: 9.5px;
            line-height: 1.35;
            margin: 0;
            padding: 0;
            background: #ffffff;
        }
        .header-box {
            text-align: center;
            border-bottom: 2px solid #e2e8f0;
            padding-bottom: 8px;
            margin-bottom: 10px;
        }
        .org-name {
            font-size: 17px;
            font-weight: bold;
            color: #c2410c;
            letter-spacing: 0.5px;
            margin-bottom: 2px;
            text-transform: uppercase;
        }
        .org-details {
            font-size: 8.5px;
            color: #64748b;
            margin-bottom: 5px;
        }
        .statement-title {
            display: inline-block;
            background-color: #ffedd5;
            color: #9a3412;
            border: 1px solid #fdba74;
            padding: 3px 14px;
            font-size: 10.5px;
            font-weight: bold;
            border-radius: 4px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .meta-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 10px;
            font-size: 9px;
        }
        .meta-table td {
            padding: 2px 4px;
            border: none;
        }
        .summary-grid {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 12px;
        }
        .summary-box {
            width: 25%;
            padding: 6px 8px;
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
        .summary-box.warning {
            background-color: #fffbeb;
            border-color: #d97706;
        }
        .summary-label {
            font-size: 8px;
            font-weight: bold;
            text-transform: uppercase;
            color: #64748b;
            margin-bottom: 2px;
        }
        .summary-val {
            font-size: 13px;
            font-weight: bold;
            color: #0f172a;
        }
        .summary-sub {
            font-size: 7.5px;
            color: #64748b;
            margin-top: 1px;
        }
        .section-title {
            font-size: 10px;
            font-weight: bold;
            color: #0f172a;
            margin-top: 12px;
            margin-bottom: 5px;
            padding-bottom: 2px;
            border-bottom: 1.5px solid #cbd5e1;
            text-transform: uppercase;
            letter-spacing: 0.3px;
        }
        table.data-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 12px;
        }
        table.data-table th {
            background-color: #f1f5f9;
            color: #334155;
            font-weight: bold;
            font-size: 8px;
            text-transform: uppercase;
            padding: 5px 4px;
            border: 1px solid #cbd5e1;
            text-align: left;
        }
        table.data-table td {
            padding: 4px 4px;
            border: 1px solid #e2e8f0;
            font-size: 8.5px;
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
            padding: 1px 4px;
            border-radius: 3px;
            font-size: 7px;
            font-weight: bold;
            text-transform: uppercase;
        }
        .badge-paid {
            background-color: #dcfce7;
            color: #15803d;
            border: 0.5px solid #86efac;
        }
        .badge-partial {
            background-color: #fef3c7;
            color: #b45309;
            border: 0.5px solid #fde68a;
        }
        .badge-unpaid {
            background-color: #fee2e2;
            color: #b91c1c;
            border: 0.5px solid #fca5a5;
        }
        .total-row td {
            font-weight: bold;
            font-size: 9px;
            background-color: #f8fafc;
            border-top: 2px solid #94a3b8;
        }
        .footer-signatures {
            width: 100%;
            margin-top: 24px;
            border-collapse: collapse;
        }
        .footer-signatures td {
            width: 33.33%;
            text-align: center;
            vertical-align: bottom;
            border: none;
            padding-top: 30px;
        }
        .sign-line {
            border-top: 1px dashed #94a3b8;
            margin: 0 15px;
            padding-top: 4px;
            font-size: 8px;
            color: #475569;
            font-weight: bold;
        }
    </style>
</head>
<body>

    <!-- Organization & Statement Header -->
    <div class="header-box">
        <div class="org-name">{{ $organization->name ?? 'Community Donation Management' }}</div>
        @if(!empty($organization->address) || !empty($organization->phone))
            <div class="org-details">
                {{ $organization->address ?? '' }} 
                @if(!empty($organization->phone)) • Contact: {{ $organization->phone }} @endif
            </div>
        @endif
        <div class="statement-title">Expense & Vendor Disbursement Statement</div>
    </div>

    <!-- Metadata / Filter Information -->
    <table class="meta-table">
        <tr>
            <td style="width: 50%;">
                <strong>Statement Period:</strong> 
                @if(!empty($filters['date_from']) || !empty($filters['date_to']))
                    {{ $filters['date_from'] ?? 'Earliest' }} to {{ $filters['date_to'] ?? 'Latest' }}
                @else
                    All Recorded Expenses (Full Statement)
                @endif
            </td>
            <td style="width: 50%; text-align: right;">
                <strong>Event / Cause:</strong> {{ $eventName ?? 'All Events / General' }}
            </td>
        </tr>
        <tr>
            <td>
                <strong>Generated On:</strong> {{ date('d M Y, h:i A') }}
            </td>
            <td style="text-align: right;">
                <strong>Status Filter:</strong> 
                @if(!empty($filters['payment_status']))
                    {{ strtoupper(str_replace('_', ' ', $filters['payment_status'])) }}
                @else
                    All Statuses
                @endif
                @if(!empty($filters['vendor_name']))
                    • <strong>Vendor:</strong> {{ $filters['vendor_name'] }}
                @endif
            </td>
        </tr>
    </table>

    <!-- Financial KPI Summary Cards -->
    <table class="summary-grid">
        <tr>
            <td class="summary-box primary">
                <div class="summary-label">Total Contracted / Budget</div>
                <div class="summary-val">₹{{ number_format($summary['totalAgreed'] ?? 0, 2) }}</div>
                <div class="summary-sub">{{ $summary['totalCount'] ?? count($expenses) }} Total Expense Entries</div>
            </td>
            <td class="summary-box success">
                <div class="summary-label">Total Paid So Far</div>
                <div class="summary-val" style="color: #16a34a;">₹{{ number_format($summary['totalPaid'] ?? 0, 2) }}</div>
                <div class="summary-sub">
                    @if(($summary['totalAgreed'] ?? 0) > 0)
                        {{ round((($summary['totalPaid'] ?? 0) / $summary['totalAgreed']) * 100, 1) }}% of Total Billed
                    @else
                        100%
                    @endif
                </div>
            </td>
            <td class="summary-box warning">
                <div class="summary-label">Pending Balance Due</div>
                <div class="summary-val" style="color: #d97706;">₹{{ number_format($summary['totalRemaining'] ?? 0, 2) }}</div>
                <div class="summary-sub">
                    @if(($summary['totalRemaining'] ?? 0) > 0)
                        Pending Future Installments
                    @else
                        All Expenses Settled
                    @endif
                </div>
            </td>
            <td class="summary-box">
                <div class="summary-label">Vendors Count</div>
                <div class="summary-val">{{ count($vendors ?? []) }}</div>
                <div class="summary-sub">{{ count($events ?? []) }} Associated Events</div>
            </td>
        </tr>
    </table>

    <!-- 1. VENDOR-WISE PAYMENT SUMMARY BREAKDOWN -->
    @if(!empty($vendors) && count($vendors) > 0)
        <div class="section-title">1. Vendor-Wise Payment Summary Breakdown</div>
        <table class="data-table">
            <thead>
                <tr>
                    <th style="width: 4%;" class="text-center">#</th>
                    <th style="width: 28%;">Vendor Name</th>
                    <th style="width: 18%;">Associated Event(s)</th>
                    <th style="width: 8%;" class="text-center">Bills</th>
                    <th style="width: 13%;" class="text-right">Total Cost (₹)</th>
                    <th style="width: 13%;" class="text-right">Paid (₹)</th>
                    <th style="width: 13%;" class="text-right">Balance Due (₹)</th>
                    <th style="width: 11%;" class="text-center">Status</th>
                </tr>
            </thead>
            <tbody>
                @php 
                    $vTotBilled = 0; 
                    $vTotPaid = 0; 
                    $vTotDue = 0; 
                    $vTotBills = 0;
                @endphp
                @foreach($vendors as $idx => $v)
                    @php
                        $vTotBilled += (float) ($v['total_amount'] ?? 0);
                        $vTotPaid += (float) ($v['paid_amount'] ?? 0);
                        $vTotDue += (float) ($v['remaining_amount'] ?? 0);
                        $vTotBills += (int) ($v['count'] ?? 0);
                    @endphp
                    <tr>
                        <td class="text-center" style="color: #64748b;">{{ $idx + 1 }}</td>
                        <td><strong>{{ $v['vendor_name'] }}</strong></td>
                        <td>
                            <span style="color: #64748b; font-size: 7.5px;">
                                {{ !empty($v['events']) ? implode(', ', $v['events']) : 'General' }}
                            </span>
                        </td>
                        <td class="text-center">{{ $v['count'] }}</td>
                        <td class="text-right">₹{{ number_format($v['total_amount'] ?? 0, 2) }}</td>
                        <td class="text-right" style="color: #16a34a; font-weight: bold;">
                            ₹{{ number_format($v['paid_amount'] ?? 0, 2) }}
                        </td>
                        <td class="text-right" style="color: {{ ($v['remaining_amount'] ?? 0) > 0 ? '#b45309' : '#64748b' }}; font-weight: bold;">
                            ₹{{ number_format($v['remaining_amount'] ?? 0, 2) }}
                        </td>
                        <td class="text-center">
                            @if(($v['status'] ?? '') === 'fully_paid')
                                <span class="badge badge-paid">SETTLED</span>
                            @elseif(($v['status'] ?? '') === 'partial')
                                <span class="badge badge-partial">PARTIAL</span>
                            @else
                                <span class="badge badge-unpaid">UNPAID</span>
                            @endif
                        </td>
                    </tr>
                @endforeach
            </tbody>
            <tfoot>
                <tr class="total-row">
                    <td colspan="3" class="text-right" style="padding-right: 6px;">VENDOR TOTALS:</td>
                    <td class="text-center">{{ $vTotBills }}</td>
                    <td class="text-right">₹{{ number_format($vTotBilled, 2) }}</td>
                    <td class="text-right" style="color: #16a34a;">₹{{ number_format($vTotPaid, 2) }}</td>
                    <td class="text-right" style="color: #b45309;">₹{{ number_format($vTotDue, 2) }}</td>
                    <td></td>
                </tr>
            </tfoot>
        </table>
    @endif

    <!-- 2. EVENT-WISE SUMMARY BREAKDOWN (if multi-event) -->
    @if(!empty($events) && count($events) > 1 && empty($filters['event_id']))
        <div class="section-title">2. Event-Wise Summary Breakdown</div>
        <table class="data-table">
            <thead>
                <tr>
                    <th style="width: 35%;">Event / Cause Name</th>
                    <th style="width: 15%;" class="text-center">Bills Count</th>
                    <th style="width: 25%;" class="text-right">Total Billed (₹)</th>
                    <th style="width: 25%;" class="text-right">Total Paid (₹)</th>
                </tr>
            </thead>
            <tbody>
                @foreach($events as $evt)
                    <tr>
                        <td><strong>{{ $evt['event_name'] }}</strong></td>
                        <td class="text-center">{{ $evt['count'] }}</td>
                        <td class="text-right">₹{{ number_format($evt['total_amount'] ?? 0, 2) }}</td>
                        <td class="text-right" style="color: #16a34a; font-weight: bold;">
                            ₹{{ number_format($evt['paid_amount'] ?? 0, 2) }}
                        </td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    @endif

    <!-- 3. DETAILED EXPENSE ENTRIES (CHRONOLOGICAL DESC) -->
    <div class="section-title">
        {{ (!empty($vendors) && count($vendors) > 0) ? ((!empty($events) && count($events) > 1 && empty($filters['event_id'])) ? '3. ' : '2. ') : '1. ' }}Detailed Expense & Disbursement Ledger (Latest First)
    </div>
    <table class="data-table">
        <thead>
            <tr>
                <th style="width: 4%;" class="text-center">#</th>
                <th style="width: 10%;">Date</th>
                <th style="width: 10%;">Voucher #</th>
                <th style="width: 22%;">Vendor & Description</th>
                <th style="width: 15%;">Event / Cause</th>
                <th style="width: 12%;" class="text-right">Cost (₹)</th>
                <th style="width: 12%;" class="text-right">Paid (₹)</th>
                <th style="width: 10%;" class="text-right">Due (₹)</th>
                <th style="width: 9%;" class="text-center">Status</th>
            </tr>
        </thead>
        <tbody>
            @forelse($expenses as $idx => $e)
                @php
                    $cost = (float) ($e->total_amount > 0 ? $e->total_amount : $e->amount);
                    $paid = (float) ($e->paid_amount > 0 ? $e->paid_amount : ($e->payment_status === 'fully_paid' ? $cost : 0));
                    $due = max(0.0, round($cost - $paid, 2));
                @endphp
                <tr>
                    <td class="text-center" style="color: #64748b;">{{ $idx + 1 }}</td>
                    <td>
                        {{ $e->expense_date ? date('d-m-Y', strtotime($e->expense_date)) : '—' }}
                    </td>
                    <td>
                        <strong>{{ $e->reference_number ?? ('EXP-#' . $e->id) }}</strong>
                    </td>
                    <td>
                        <strong>{{ $e->vendor_name ?: 'Direct Vendor' }}</strong>
                        @if(!empty($e->description) || !empty($e->category))
                            <div style="font-size: 7.5px; color: #64748b;">
                                {{ implode(' • ', array_filter([strtoupper($e->category ?? ''), $e->description])) }}
                            </div>
                        @endif
                    </td>
                    <td>
                        {{ $e->event->name ?? 'General' }}
                    </td>
                    <td class="text-right">
                        ₹{{ number_format($cost, 2) }}
                    </td>
                    <td class="text-right" style="color: #16a34a; font-weight: bold;">
                        ₹{{ number_format($paid, 2) }}
                    </td>
                    <td class="text-right" style="color: {{ $due > 0 ? '#b45309' : '#64748b' }};">
                        ₹{{ number_format($due, 2) }}
                    </td>
                    <td class="text-center">
                        @if($due <= 0.01 && $cost > 0)
                            <span class="badge badge-paid">PAID</span>
                        @elseif($paid > 0)
                            <span class="badge badge-partial">PARTIAL</span>
                        @else
                            <span class="badge badge-unpaid">UNPAID</span>
                        @endif
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="9" class="text-center" style="padding: 14px; color: #94a3b8;">
                        No expenses recorded matching the selected criteria.
                    </td>
                </tr>
            @endforelse
        </tbody>
        <tfoot>
            <tr class="total-row">
                <td colspan="5" class="text-right" style="padding-right: 6px;">GRAND TOTALS:</td>
                <td class="text-right">₹{{ number_format($summary['totalAgreed'] ?? 0, 2) }}</td>
                <td class="text-right" style="color: #16a34a;">₹{{ number_format($summary['totalPaid'] ?? 0, 2) }}</td>
                <td class="text-right" style="color: #b45309;">₹{{ number_format($summary['totalRemaining'] ?? 0, 2) }}</td>
                <td></td>
            </tr>
        </tfoot>
    </table>

    <!-- Signatures -->
    <table class="footer-signatures">
        <tr>
            <td>
                <div class="sign-line">Treasurer / Cashier</div>
            </td>
            <td>
                <div class="sign-line">Secretary</div>
            </td>
            <td>
                <div class="sign-line">President / Trustee</div>
            </td>
        </tr>
    </table>

</body>
</html>


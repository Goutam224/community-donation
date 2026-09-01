<!DOCTYPE html>
<html>
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <title>Donation Receipt - {{ $donation->receipt_number }}</title>
    <style>
        @page {
            margin: 12px;
            size: A5 landscape;
        }
        body {
            font-family: 'DejaVu Sans', sans-serif;
            background-color: #FFFDF8;
            color: #1E293B;
            margin: 0;
            padding: 8px;
        }
        .parchi-card {
            border: 3.5px solid #E65100;
            outline: 1.5px solid #E65100;
            outline-offset: -6px;
            padding: 16px 20px;
            background-color: #FFFDF8;
            position: relative;
        }
        .watermark {
            position: absolute;
            top: 50%;
            left: 50%;
            margin-left: -150px;
            margin-top: -150px;
            width: 300px;
            height: 300px;
            opacity: 0.07;
            z-index: 0;
        }
        .sacred-header {
            text-align: center;
            color: #C2410C;
            font-size: 13px;
            font-weight: bold;
            letter-spacing: 1px;
            margin-bottom: 6px;
            position: relative;
            z-index: 1;
        }
        .header-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 10px;
            position: relative;
            z-index: 1;
        }
        .header-table td {
            vertical-align: middle;
            border: none;
            padding: 0;
        }
        .deity-box {
            width: 90px;
            text-align: center;
        }
        .deity-img {
            width: 80px;
            height: 90px;
            object-fit: contain;
        }
        .org-name {
            color: #D84315;
            font-size: 17px;
            font-weight: bold;
            text-align: center;
            line-height: 1.25;
        }
        .org-sub {
            color: #C2410C;
            font-size: 12px;
            font-weight: bold;
            text-align: center;
            margin-top: 3px;
        }
        .receipt-title {
            color: #D84315;
            font-size: 17px;
            font-weight: bold;
            text-align: center;
            letter-spacing: 2px;
            margin-top: 4px;
        }
        .meta-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 6px;
            margin-bottom: 12px;
            color: #9A3412;
            font-size: 13px;
            font-weight: bold;
            position: relative;
            z-index: 1;
        }
        .meta-table td {
            border: none;
            padding: 0;
        }
        .field-row {
            width: 100%;
            margin-bottom: 10px;
            font-size: 13px;
            position: relative;
            z-index: 1;
        }
        .field-label {
            color: #C2410C;
            font-weight: bold;
            display: inline-block;
            width: 85px;
        }
        .field-value {
            color: #1E3A8A;
            font-weight: bold;
            border-bottom: 1.5px dotted #C2410C;
            display: inline-block;
            width: calc(100% - 95px);
            padding-bottom: 2px;
        }
        .bottom-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 15px;
            position: relative;
            z-index: 1;
        }
        .bottom-table td {
            border: none;
            vertical-align: bottom;
            padding: 0;
        }
        .rupee-box {
            border: 2.5px solid #D84315;
            background-color: #FFF8F0;
            padding: 6px 14px;
            display: inline-block;
            color: #D84315;
            font-size: 20px;
            font-weight: bold;
        }
        .rupee-box .amount-val {
            color: #1E3A8A;
            font-size: 22px;
            font-weight: bold;
            margin-left: 6px;
        }
        .sign-box {
            text-align: right;
            color: #C2410C;
            font-size: 13px;
            font-weight: bold;
        }
        .sign-sub {
            color: #64748B;
            font-size: 10px;
            font-weight: normal;
        }
    </style>
</head>
<body>

<div class="parchi-card">
    <!-- Ganesh Ji Center Watermark -->
    @if(file_exists(public_path('images/ganesh_ji.png')))
        <img src="{{ public_path('images/ganesh_ji.png') }}" class="watermark" alt="Watermark">
    @endif

    <div class="sacred-header">
        ॥ श्री गणेशाय नमः ॥ &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; ॥ जय माता दी ॥
    </div>

    <table class="header-table">
        <tr>
            <!-- Left Hand Side: Bhagwan Ganesh Ji PNG -->
            <td class="deity-box">
                @if(file_exists(public_path('images/ganesh_ji.png')))
                    <img src="{{ public_path('images/ganesh_ji.png') }}" class="deity-img" alt="Ganesh Ji">
                @else
                    <div style="color: #D84315; font-size: 20px;">🚩</div>
                @endif
            </td>

            <!-- Center Header -->
            <td>
                <div class="org-name">{{ $donation->organization->name }}</div>
                <div class="org-sub">{{ $donation->event->name ?? 'J.M.D. मित्र मण्डल, खुडैल' }}</div>
                <div class="receipt-title">रसीद</div>
            </td>

            <!-- Right Hand Side: Sherawali Mataji PNG -->
            <td class="deity-box">
                @if(file_exists(public_path('images/sherawali_mataji.png')))
                    <img src="{{ public_path('images/sherawali_mataji.png') }}" class="deity-img" alt="Sherawali Mataji">
                @else
                    <div style="color: #D84315; font-size: 20px;">🚩</div>
                @endif
            </td>
        </tr>
    </table>

    <table class="meta-table">
        <tr>
            <td style="text-align: left;">
                क्र. <span style="color: #1E3A8A; margin-left: 6px;">{{ $donation->receipt_number }}</span>
            </td>
            <td style="text-align: right;">
                दिनांक: <span style="color: #1E3A8A; border-bottom: 1.5px solid #C2410C; padding: 0 6px;">{{ date('d/m/Y', strtotime($donation->donated_at ?? now())) }}</span>
            </td>
        </tr>
    </table>

    <div class="field-row">
        <span class="field-label">श्रीमान :</span>
        <span class="field-value">{{ $donation->household->name ?? $donation->donor_name }} {{ !empty($donation->household->mobile) ? '(मो. ' . $donation->household->mobile . ')' : '' }}</span>
    </div>

    <div class="field-row">
        <span class="field-label">पता :</span>
        <span class="field-value">{{ !empty($donation->household->address) ? $donation->household->address : 'ग्राम खुडैल' }}</span>
    </div>

    <div class="field-row">
        <span class="field-label">अक्षरी रु. :</span>
        <span class="field-value">₹ {{ number_format($donation->amount, 2) }} ({{ strtoupper($donation->payment_method ?? 'CASH') }})</span>
    </div>

    <div class="field-row">
        <span class="field-label">बाबत :</span>
        <span class="field-value">{{ $donation->event->name ?? 'उत्सव दान सहयोग' }} &nbsp;&nbsp;&nbsp;&nbsp; <em>(सधन्यवाद प्राप्त हुए।)</em></span>
    </div>

    <table class="bottom-table">
        <tr>
            <td style="text-align: left;">
                <div class="rupee-box">
                    ₹ <span class="amount-val">{{ number_format($donation->amount) }}/-</span>
                </div>
            </td>
            <td class="sign-box">
                @if(!empty($donation->collector->name))
                    <div style="color: #1E3A8A; font-size: 12px; margin-bottom: 4px;">{{ $donation->collector->name }}</div>
                @endif
                <div>हस्ता. प्राप्तकर्ता</div>
                <div class="sign-sub">(अधिकृत संग्रहकर्ता)</div>
            </td>
        </tr>
    </table>
</div>

</body>
</html>

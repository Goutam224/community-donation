<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\HouseholdController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\EventController;
use App\Http\Controllers\Api\DonationController;
use App\Http\Controllers\Api\DonationReportController;
use App\Http\Controllers\Api\ExpenseController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DonationReceiptController;
use App\Http\Controllers\Api\DonationReceiptPdfController;
use App\Http\Controllers\Api\HouseholdLedgerController;
use App\Http\Controllers\Api\EventLedgerController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\CashHandoverController;
use App\Http\Controllers\Api\MasterCategoryController;
use App\Http\Controllers\Api\OrganizationController;
Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'timestamp' => now()->toIso8601String(),
    ]);
});

/*
|--------------------------------------------------------------------------
| Authentication
|--------------------------------------------------------------------------
*/

Route::prefix('auth')->group(function () {

    /*
    |--------------------------------------------------------------------------
    | Login
    |--------------------------------------------------------------------------
    */

    Route::post('/login', [
        AuthController::class,
        'login',
    ]);

    Route::post('/register', [
        AuthController::class,
        'register',
    ]);

    /*
    |--------------------------------------------------------------------------
    | Authenticated routes
    |--------------------------------------------------------------------------
    */

    Route::middleware('auth:sanctum')->group(function () {


    Route::get('/me', [
            AuthController::class,
            'me',
        ]);

        Route::post('/logout', [
            AuthController::class,
            'logout',
        ]);
    });
});


/*
|--------------------------------------------------------------------------
| Household Routes
|--------------------------------------------------------------------------
*/

Route::middleware('auth:sanctum')
    ->prefix('households')
    ->group(function () {

        Route::get('/', [
            HouseholdController::class,
            'index',
        ]);

        Route::post('/', [
            HouseholdController::class,
            'store',
        ]);

        /*
        |--------------------------------------------------------------------------
        | Mobile search MUST come before /{id}
        |--------------------------------------------------------------------------
        */

       Route::get(
    '/search/mobile',
    [
        HouseholdController::class,
        'searchByMobile',
    ]
);

        Route::get(
            '/search/name',
            [
                HouseholdController::class,
                'searchByName',
            ]
        );

        Route::get('/{id}', [
            HouseholdController::class,
            'show',
        ]);

        Route::put('/{id}', [
            HouseholdController::class,
            'update',
        ]);

        Route::delete('/{id}', [
            HouseholdController::class,
            'destroy',
        ]);
    });

    /*
|--------------------------------------------------------------------------
| Event Routes
|--------------------------------------------------------------------------
*/

Route::middleware('auth:sanctum')
    ->prefix('events')
    ->group(function () {

        Route::get('/', [
            EventController::class,
            'index',
        ]);

        Route::post('/', [
            EventController::class,
            'store',
        ]);

        Route::get('/{id}', [
            EventController::class,
            'show',
        ]);

        Route::put('/{id}', [
            EventController::class,
            'update',
        ]);

        Route::delete('/{id}', [
            EventController::class,
            'destroy',
        ]);
    });

    Route::middleware('auth:sanctum')
    ->prefix('donations')
    ->group(function () {

        Route::get('/', [
            DonationController::class,
            'index',
        ]);

        Route::post('/', [
            DonationController::class,
            'store',
        ]);

        Route::get('/{id}', [
            DonationController::class,
            'show',
        ]);

        Route::put('/{id}', [
            DonationController::class,
            'update',
        ]);

        Route::delete('/{id}', [
            DonationController::class,
            'destroy',
        ]);

        Route::post('/{id}/payments', [
            DonationController::class,
            'addPayment',
        ]);

        Route::delete('/{id}/payments/{paymentId}', [
            DonationController::class,
            'deletePayment',
        ]);
    });

    Route::middleware('auth:sanctum')
    ->prefix('reports')
    ->group(function () {

        Route::get('/organization', [
            DonationReportController::class,
            'organization',
        ]);

        Route::get('/annual/{year}', [
    DonationReportController::class,
    'annual',
]);

        Route::get('/events/{eventId}', [
            DonationReportController::class,
            'event',
        ]);

        Route::get('/households/{householdId}', [
            DonationReportController::class,
            'household',
        ]);

        Route::get('/collectors/{collectorId}', [
            DonationReportController::class,
            'collector',
        ]);

        Route::get('/daily-collection', [
            DonationReportController::class,
            'dailyCollection',
        ]);

        Route::get('/daily-collection/pdf', [
            DonationReportController::class,
            'dailyCollectionPdf',
        ]);

        Route::get('/event-financials', [
            DonationReportController::class,
            'eventFinancials',
        ]);
    });

    Route::middleware('auth:sanctum')
    ->prefix('expenses')
    ->group(function () {

        Route::get('/', [
            ExpenseController::class,
            'index',
        ]);

        Route::post('/', [
            ExpenseController::class,
            'store',
        ]);

        Route::get('/pdf', [
            ExpenseController::class,
            'downloadPdf',
        ]);

        Route::get('/{id}', [
            ExpenseController::class,
            'show',
        ]);

        Route::put('/{id}', [
            ExpenseController::class,
            'update',
        ]);

        Route::post('/{id}/payments', [
            ExpenseController::class,
            'addPayment',
        ]);

        Route::delete('/{id}/payments/{paymentId}', [
            ExpenseController::class,
            'deletePayment',
        ]);

        Route::delete('/{id}', [
            ExpenseController::class,
            'destroy',
        ]);
    });

 Route::get('/public/donations/{donationId}/receipt', [DonationReceiptController::class, 'show']);
 Route::get('/public/donations/{donationId}/receipt/pdf', [DonationReceiptPdfController::class, 'show']);

 Route::middleware('auth:sanctum')->group(function () {

    Route::get('/dashboard', [
        DashboardController::class,
        'index',
    ]);

    Route::get('/donations/{donationId}/receipt', [
        DonationReceiptController::class,
        'show',
    ]);

    Route::get('/households/{householdId}/ledger', [
        HouseholdLedgerController::class,
        'show',
    ]);


    Route::get(
    '/events/{eventId}/ledger',
    [EventLedgerController::class, 'show']
);

Route::get(
    '/donations/{donationId}/receipt/pdf',
    [DonationReceiptPdfController::class, 'show']
);

/*
|--------------------------------------------------------------------------
| Cash Handover & Collector Settlements
|--------------------------------------------------------------------------
*/
Route::get('/cash-handovers', [CashHandoverController::class, 'index']);
Route::post('/cash-handovers', [CashHandoverController::class, 'store']);
Route::delete('/cash-handovers/{id}', [CashHandoverController::class, 'destroy']);
Route::get('/cash-handovers/collectors-summary', [CashHandoverController::class, 'collectorsSummary']);

/*
|--------------------------------------------------------------------------
| Dynamic Master Categories (Event Types, Expense Categories & Causes)
|--------------------------------------------------------------------------
*/
Route::get('/master-categories', [MasterCategoryController::class, 'index']);
Route::post('/master-categories', [MasterCategoryController::class, 'store']);
Route::put('/master-categories/{id}', [MasterCategoryController::class, 'update']);
Route::delete('/master-categories/{id}', [MasterCategoryController::class, 'destroy']);

});


Route::middleware('auth:sanctum')->group(function () {
    Route::get(
        '/users',
        [UserController::class, 'index']
    );

    Route::get(
        '/users/{id}',
        [UserController::class, 'show']
    );

    Route::get(
        '/me',
        [UserController::class, 'me']
    );

    Route::post(
        '/change-password',
        [UserController::class, 'changePassword']
    );
});

Route::middleware([
    'auth:sanctum',
    'role:super_admin,admin'
])->group(function () {

    Route::post(
        '/users',
        [UserController::class, 'store']
    );

    Route::put(
        '/users/{id}',
        [UserController::class, 'update']
    );

    Route::get(
        '/permissions/catalog',
        [UserController::class, 'permissionsCatalog']
    );

    Route::put(
        '/users/{id}/permissions',
        [UserController::class, 'updatePermissions']
    );

    Route::delete(
        '/users/{id}',
        [UserController::class, 'destroy']
    );

    Route::match(
        ['patch', 'post'],
        '/users/{id}/verify',
        [UserController::class, 'toggleVerification']
    );
});

/*
|--------------------------------------------------------------------------
| Organization Management (Super Admin & Multi-Tenant Context)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->prefix('organizations')->group(function () {
    Route::get('/', [OrganizationController::class, 'index']);
    Route::post('/', [OrganizationController::class, 'store']);
    Route::get('/{id}', [OrganizationController::class, 'show']);
    Route::put('/{id}', [OrganizationController::class, 'update']);
    Route::delete('/{id}', [OrganizationController::class, 'destroy']);
    Route::post('/switch/{id}', [OrganizationController::class, 'switchOrg']);
});
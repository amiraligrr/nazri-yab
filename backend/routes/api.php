<?php

declare(strict_types=1);

use NazriYab\Controllers\AdvertisementController;
use NazriYab\Controllers\AuthController;
use NazriYab\Controllers\DonationController;
use NazriYab\Controllers\PublicController;
use NazriYab\Controllers\ReportController;
use NazriYab\Controllers\SupportController;
use NazriYab\Controllers\TileController;
use NazriYab\Controllers\PaymentController;
use NazriYab\Controllers\SitemapController;
use NazriYab\Controllers\Admin\AdminAdController;
use NazriYab\Controllers\Admin\AdminAuditController;
use NazriYab\Controllers\Admin\AdminAuthController;
use NazriYab\Controllers\Admin\AdminDashboardController;
use NazriYab\Controllers\Admin\AdminDonationController;
use NazriYab\Controllers\Admin\AdminModerationController;
use NazriYab\Controllers\Admin\AdminReportController;
use NazriYab\Controllers\Admin\AdminSettingsController;
use NazriYab\Controllers\Admin\AdminSupportController;
use NazriYab\Controllers\Admin\AdminUserController;
use NazriYab\Core\MiddlewareRateLimit;
use NazriYab\Core\Response;
use NazriYab\Core\Router;
use NazriYab\Middleware\AdminMiddleware;
use NazriYab\Middleware\AuthMiddleware;
use NazriYab\Middleware\OptionalAuthMiddleware;

return static function (Router $router): void {
    $router->get('/', static fn (): Response => Response::ok([
        'name'    => 'NazriYab API',
        'version' => 'v1',
        'docs'    => '/api/v1/health',
    ]));

    // ---------------------------------------------------------------------
    // Public
    // ---------------------------------------------------------------------
    $router->get('/health', [PublicController::class, 'health']);
    $router->get('/settings', [PublicController::class, 'settings']);
    $router->get('/stats', [PublicController::class, 'stats']);
    $router->get('/provinces', [PublicController::class, 'provinces']);
    $router->get('/cities', [PublicController::class, 'cities']);
    $router->get('/legal/{type}', [PublicController::class, 'legal']);
    $router->get('/donation-products', [PublicController::class, 'donationProducts']);
    $router->get('/payments/status', [PaymentController::class, 'status']);
    $router->get('/supporters', [PublicController::class, 'supporters']);

    $router->get('/reports', [ReportController::class, 'index']);
    $router->get('/map/reports', [ReportController::class, 'map']);
    $router->get('/reports/{public_id}', [ReportController::class, 'show']);
    $router->get('/reports/{public_id}/images/{image_id}', [ReportController::class, 'image'], [OptionalAuthMiddleware::class]);

    $router->get('/tiles/{style}/{z}/{x}/{y}', [TileController::class, 'show']);
    $router->get('/sitemap.xml', [SitemapController::class, 'index']);

    $router->get('/ads', [AdvertisementController::class, 'index']);
    $router->get('/ads/{id}/image', [AdvertisementController::class, 'image']);
    $router->post('/ads/{id}/impression', [AdvertisementController::class, 'impression'], [
        new MiddlewareRateLimit('ad_impression', 240, 3600),
    ]);
    $router->post('/ads/{id}/click', [AdvertisementController::class, 'click'], [
        new MiddlewareRateLimit('ad_click', 120, 3600),
    ]);

    $router->post('/support/messages', [SupportController::class, 'store'], [
        OptionalAuthMiddleware::class,
        new MiddlewareRateLimit('support_create', 5, 86400),
    ]);

    // ---------------------------------------------------------------------
    // User auth & account
    // ---------------------------------------------------------------------
    $router->post('/auth/register', [AuthController::class, 'register'], [
        new MiddlewareRateLimit('register_ip', 10, 3600),
    ]);
    $router->post('/auth/logout', [AuthController::class, 'logout'], [AuthMiddleware::class]);
    $router->get('/users/me', [AuthController::class, 'me'], [AuthMiddleware::class]);
    $router->patch('/users/me', [AuthController::class, 'update'], [AuthMiddleware::class]);
    $router->delete('/users/me', [AuthController::class, 'deleteAccount'], [AuthMiddleware::class]);
    $router->get('/users/me/sessions', [AuthController::class, 'sessions'], [AuthMiddleware::class]);
    $router->delete('/users/me/sessions/{id}', [AuthController::class, 'revokeSession'], [AuthMiddleware::class]);
    $router->get('/users/me/donations', [AuthController::class, 'myDonations'], [AuthMiddleware::class]);
    $router->get('/users/me/reports', [ReportController::class, 'mine'], [AuthMiddleware::class]);
    $router->get('/users/me/reports/{public_id}', [ReportController::class, 'mineShow'], [AuthMiddleware::class]);

    $router->get('/users/me/support-messages', [SupportController::class, 'index'], [AuthMiddleware::class]);
    $router->get('/users/me/support-messages/{public_id}', [SupportController::class, 'show'], [AuthMiddleware::class]);

    // ---------------------------------------------------------------------
    // Reports (authenticated writes)
    // ---------------------------------------------------------------------
    $router->post('/reports', [ReportController::class, 'store'], [
        AuthMiddleware::class,
        new MiddlewareRateLimit('report_create', 30, 3600, 'user'),
    ]);
    $router->patch('/reports/{public_id}', [ReportController::class, 'update'], [
        AuthMiddleware::class,
        new MiddlewareRateLimit('report_update', 60, 3600, 'user'),
    ]);
    $router->post('/reports/{public_id}/images', [ReportController::class, 'uploadImage'], [
        AuthMiddleware::class,
        new MiddlewareRateLimit('report_image', 20, 3600, 'user'),
    ]);
    $router->delete('/reports/{public_id}/images/{image_id}', [ReportController::class, 'deleteImage'], [AuthMiddleware::class]);
    $router->post('/reports/{public_id}/closure-requests', [ReportController::class, 'closure'], [
        AuthMiddleware::class,
        new MiddlewareRateLimit('closure_request', 5, 86400, 'user'),
    ]);

    // ---------------------------------------------------------------------
    // Donations
    // ---------------------------------------------------------------------
    $router->post('/donations/verify', [DonationController::class, 'verify'], [
        AuthMiddleware::class,
        new MiddlewareRateLimit('donation_verify', 20, 3600, 'user'),
    ]);
    $router->get('/donations', [DonationController::class, 'index'], [AuthMiddleware::class]);
    $router->get('/donations/{public_id}', [DonationController::class, 'show'], [AuthMiddleware::class]);

    // ---------------------------------------------------------------------
    // Admin authentication (separate from user accounts)
    // ---------------------------------------------------------------------
    $router->post('/admin/auth/login', [AdminAuthController::class, 'login'], [
        new MiddlewareRateLimit('admin_login', 10, 900),
    ]);
    $router->get('/admin/auth/me', [AdminAuthController::class, 'me'], [AdminMiddleware::class]);
    $router->post('/admin/auth/logout', [AdminAuthController::class, 'logout'], [AdminMiddleware::class]);

    $admin = static fn (array $handler, array $extra = []): array => array_merge([AdminMiddleware::class], $extra);

    $router->get('/admin/payments/status', [\NazriYab\Controllers\Admin\AdminPaymentController::class, 'status'], $admin([]));
    $router->get('/admin/dashboard', [AdminDashboardController::class, 'dashboard'], $admin([]));
    $router->get('/admin/analytics', [AdminDashboardController::class, 'analytics'], $admin([]));
    $router->get('/admin/system/health', [AdminDashboardController::class, 'health'], $admin([]));
    $router->get('/admin/system/logs', [AdminDashboardController::class, 'systemLogs'], $admin([]));

    $router->get('/admin/users', [AdminUserController::class, 'index'], $admin([]));
    $router->get('/admin/users/export.csv', [AdminUserController::class, 'export'], $admin([new MiddlewareRateLimit('admin_export', 20, 3600, 'user')]));
    $router->get('/admin/users/{id}', [AdminUserController::class, 'show'], $admin([]));
    $router->patch('/admin/users/{id}/status', [AdminUserController::class, 'updateStatus'], $admin([]));
    $router->delete('/admin/users/{id}/sessions', [AdminUserController::class, 'revokeSessions'], $admin([]));
    $router->delete('/admin/users/{id}', [AdminUserController::class, 'destroy'], $admin([]));

    $router->get('/admin/reports', [AdminReportController::class, 'index'], $admin([]));
    $router->get('/admin/reports/export.csv', [AdminReportController::class, 'export'], $admin([new MiddlewareRateLimit('admin_export', 20, 3600, 'user')]));
    $router->get('/admin/reports/closure-requests', [AdminReportController::class, 'closureRequests'], $admin([]));
    $router->post('/admin/reports/closure-requests/{id}/approve', [AdminReportController::class, 'closureApprove'], $admin([]));
    $router->post('/admin/reports/closure-requests/{id}/reject', [AdminReportController::class, 'closureReject'], $admin([]));
    $router->get('/admin/reports/images/{image_id}', [AdminReportController::class, 'image'], $admin([]));
    $router->get('/admin/reports/map', [AdminReportController::class, 'map'], $admin([]));
    $router->get('/admin/reports/{id}', [AdminReportController::class, 'show'], $admin([]));
    $router->patch('/admin/reports/{id}', [AdminReportController::class, 'update'], $admin([]));
    $router->post('/admin/reports/{id}/approve', [AdminReportController::class, 'approve'], $admin([]));
    $router->post('/admin/reports/{id}/reject', [AdminReportController::class, 'reject'], $admin([]));
    $router->post('/admin/reports/{id}/needs-revision', [AdminReportController::class, 'revision'], $admin([]));
    $router->post('/admin/reports/{id}/close', [AdminReportController::class, 'close'], $admin([]));

    $router->get('/admin/donations', [AdminDonationController::class, 'index'], $admin([]));
    $router->get('/admin/donations/export.csv', [AdminDonationController::class, 'export'], $admin([new MiddlewareRateLimit('admin_export', 20, 3600, 'user')]));
    $router->get('/admin/donations/{id}', [AdminDonationController::class, 'show'], $admin([]));
    $router->get('/admin/supporters', [AdminDonationController::class, 'supporters'], $admin([]));
    $router->patch('/admin/supporters/{id}', [AdminDonationController::class, 'hideSupporter'], $admin([]));

    $router->get('/admin/ads', [AdminAdController::class, 'index'], $admin([]));
    $router->post('/admin/ads', [AdminAdController::class, 'store'], $admin([]));
    $router->get('/admin/ads/{id}', [AdminAdController::class, 'stats'], $admin([]));
    $router->patch('/admin/ads/{id}', [AdminAdController::class, 'update'], $admin([]));
    $router->post('/admin/ads/{id}/image', [AdminAdController::class, 'replaceImage'], $admin([]));
    $router->delete('/admin/ads/{id}', [AdminAdController::class, 'destroy'], $admin([]));
    $router->get('/admin/ads/{id}/image', [AdminAdController::class, 'image'], $admin([]));
    $router->get('/admin/ads/{id}/stats', [AdminAdController::class, 'stats'], $admin([]));

    $router->get('/admin/moderation/rules', [AdminModerationController::class, 'rules'], $admin([]));
    $router->post('/admin/moderation/rules', [AdminModerationController::class, 'store'], $admin([]));
    $router->patch('/admin/moderation/rules/{id}', [AdminModerationController::class, 'update'], $admin([]));
    $router->delete('/admin/moderation/rules/{id}', [AdminModerationController::class, 'destroy'], $admin([]));
    $router->post('/admin/moderation/test', [AdminModerationController::class, 'test'], $admin([]));
    $router->get('/admin/moderation/logs', [AdminModerationController::class, 'logs'], $admin([]));
    $router->get('/admin/moderation/flagged', [AdminModerationController::class, 'flaggedReports'], $admin([]));

    $router->get('/admin/settings', [AdminSettingsController::class, 'show'], $admin([]));
    $router->patch('/admin/settings', [AdminSettingsController::class, 'update'], $admin([]));
    $router->get('/admin/legal/{type}', [AdminSettingsController::class, 'legal'], $admin([]));
    $router->put('/admin/legal/{type}', [AdminSettingsController::class, 'updateLegal'], $admin([]));
    $router->get('/admin/geo/provinces', [AdminSettingsController::class, 'provinces'], $admin([]));
    $router->post('/admin/geo/provinces', [AdminSettingsController::class, 'storeProvince'], $admin([]));
    $router->patch('/admin/geo/provinces/{id}', [AdminSettingsController::class, 'updateProvince'], $admin([]));
    $router->get('/admin/geo/cities', [AdminSettingsController::class, 'cities'], $admin([]));
    $router->post('/admin/geo/cities', [AdminSettingsController::class, 'storeCity'], $admin([]));
    $router->patch('/admin/geo/cities/{id}', [AdminSettingsController::class, 'updateCity'], $admin([]));

    $router->get('/admin/donation-products', [AdminSettingsController::class, 'products'], $admin([]));
    $router->post('/admin/donation-products', [AdminSettingsController::class, 'storeProduct'], $admin([]));
    $router->patch('/admin/donation-products/{id}', [AdminSettingsController::class, 'updateProduct'], $admin([]));
    $router->delete('/admin/donation-products/{id}', [AdminSettingsController::class, 'destroyProduct'], $admin([]));

    $router->get('/admin/support-messages', [AdminSupportController::class, 'index'], $admin([]));
    $router->get('/admin/support-messages/{id}', [AdminSupportController::class, 'show'], $admin([]));
    $router->post('/admin/support-messages/{id}/reply', [AdminSupportController::class, 'reply'], $admin([]));
    $router->post('/admin/support-messages/{id}/close', [AdminSupportController::class, 'close'], $admin([]));

    $router->get('/admin/audit-logs', [AdminAuditController::class, 'index'], $admin([]));
    $router->get('/admin/audit-logs/export.csv', [AdminAuditController::class, 'export'], $admin([new MiddlewareRateLimit('admin_export', 20, 3600, 'user')]));
};

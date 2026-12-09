<?php

declare(strict_types=1);

use NazriYab\Core\Db;
use NazriYab\Core\Log;
use NazriYab\Services\ReportService;
use NazriYab\Services\SettingService;

require __DIR__ . '/../bootstrap.php';

$result = [
    'expired_reports' => 0,
    'rate_limits'     => 0,
    'idempotency'     => 0,
    'sessions'        => 0,
    'ad_events'       => 0,
];

try {
    $result['expired_reports'] = ReportService::expireDue();

    $result['rate_limits'] = Db::run('DELETE FROM rate_limits WHERE expires_at < NOW() LIMIT 1000')->rowCount();
    $result['idempotency'] = Db::run('DELETE FROM idempotency_keys WHERE expires_at < NOW() LIMIT 1000')->rowCount();
    $result['sessions'] = Db::run(
        'UPDATE user_sessions SET revoked_at = NOW()
         WHERE revoked_at IS NULL AND (expires_at < NOW() OR absolute_expires_at < NOW()) LIMIT 1000'
    )->rowCount();
    Db::run(
        'UPDATE admin_sessions SET revoked_at = NOW()
         WHERE revoked_at IS NULL AND (expires_at < NOW() OR absolute_expires_at < NOW()) LIMIT 1000'
    );
    $result['ad_events'] = Db::run(
        'DELETE FROM ad_events WHERE created_at < DATE_SUB(NOW(), INTERVAL 90 DAY) LIMIT 1000'
    )->rowCount();

    SettingService::set('cron_last_run', date('Y-m-d H:i:s'));

    Log::info('cron', 'Scheduled maintenance completed.', $result);
    echo json_encode(['ok' => true, 'result' => $result], JSON_UNESCAPED_UNICODE) . PHP_EOL;
    exit(0);
} catch (Throwable $exception) {
    Log::error('cron', 'Scheduled maintenance failed: ' . $exception->getMessage());
    fwrite(STDERR, json_encode(['ok' => false, 'error' => $exception->getMessage()], JSON_UNESCAPED_UNICODE) . PHP_EOL);
    exit(1);
}

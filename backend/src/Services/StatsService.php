<?php

declare(strict_types=1);

namespace NazriYab\Services;

use NazriYab\Core\Config;
use NazriYab\Core\Db;

final class StatsService
{
    /** @return array<string, mixed> */
    public static function publicStats(): array
    {
        $enabled = SettingService::bool('public_stats', true);
        $donationTotals = DonationService::publicTotals();

        $stats = [
            'enabled'          => $enabled,
            'users_count'      => 0,
            'active_reports'   => 0,
            'cities_count'     => 0,
            'supporters_count' => 0,
            'donations_total_toman' => null,
            'updated_at'       => date('Y-m-d H:i:s'),
        ];

        if (!$enabled) {
            return $stats;
        }

        $stats['users_count'] = (int) Db::value('SELECT COUNT(*) FROM users WHERE deleted_at IS NULL');
        $stats['active_reports'] = (int) Db::value(
            "SELECT COUNT(*) FROM reports WHERE status = 'approved' AND deleted_at IS NULL
             AND closed_at IS NULL AND starts_at <= NOW() AND ends_at >= NOW()"
        );
        $stats['cities_count'] = (int) Db::value(
            "SELECT COUNT(DISTINCT city_id) FROM reports WHERE status = 'approved' AND deleted_at IS NULL"
        );
        $stats['supporters_count'] = $donationTotals['donors'];
        $stats['donations_total_toman'] = $donationTotals['public_total_toman'] > 0
            ? $donationTotals['public_total_toman']
            : null;

        return $stats;
    }

    /** @return array<string, mixed> */
    public static function dashboard(int $days = 30): array
    {
        $days = max(7, min(90, $days));
        $since = "DATE_SUB(CURDATE(), INTERVAL {$days} DAY)";

        $reportCounts = ['pending' => 0, 'approved' => 0, 'rejected' => 0, 'needs_revision' => 0, 'expired' => 0];
        foreach (Db::all("SELECT status, COUNT(*) AS total FROM reports WHERE deleted_at IS NULL GROUP BY status") as $row) {
            $reportCounts[(string) $row['status']] = (int) $row['total'];
        }
        $flagged = (int) Db::value("SELECT COUNT(*) FROM reports WHERE moderation_status = 'flagged' AND status = 'pending' AND deleted_at IS NULL");

        $donations = Db::one(
            "SELECT COUNT(*) AS count, COALESCE(SUM(amount_toman), 0) AS amount
             FROM donations WHERE status = 'verified'"
        ) ?? ['count' => 0, 'amount' => 0];
        $donationsToday = Db::one(
            "SELECT COUNT(*) AS count, COALESCE(SUM(amount_toman), 0) AS amount
             FROM donations WHERE status = 'verified' AND verified_at >= CURDATE()"
        ) ?? ['count' => 0, 'amount' => 0];

        return [
            'range_days' => $days,
            'users' => [
                'total'      => (int) Db::value('SELECT COUNT(*) FROM users WHERE deleted_at IS NULL'),
                'today'      => (int) Db::value('SELECT COUNT(*) FROM users WHERE deleted_at IS NULL AND created_at >= CURDATE()'),
                'dau'        => (int) Db::value('SELECT COUNT(*) FROM users WHERE deleted_at IS NULL AND last_active_at >= DATE_SUB(NOW(), INTERVAL 1 DAY)'),
                'mau'        => (int) Db::value('SELECT COUNT(*) FROM users WHERE deleted_at IS NULL AND last_active_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)'),
                'blocked'    => (int) Db::value("SELECT COUNT(*) FROM users WHERE status = 'blocked' AND deleted_at IS NULL"),
            ],
            'reports' => $reportCounts + [
                'total'    => array_sum($reportCounts),
                'flagged'  => $flagged,
                'active'   => (int) Db::value("SELECT COUNT(*) FROM reports WHERE status = 'approved' AND deleted_at IS NULL AND closed_at IS NULL AND starts_at <= NOW() AND ends_at >= NOW()"),
                'today'    => (int) Db::value('SELECT COUNT(*) FROM reports WHERE created_at >= CURDATE() AND deleted_at IS NULL'),
            ],
            'donations' => [
                'verified_count' => (int) $donations['count'],
                'verified_total_toman' => (int) $donations['amount'],
                'today_count'    => (int) $donationsToday['count'],
                'today_total_toman' => (int) $donationsToday['amount'],
                'failed_count'   => (int) Db::value("SELECT COUNT(*) FROM donations WHERE status = 'failed'"),
                'supporters'     => (int) Db::value('SELECT COUNT(*) FROM supporters'),
            ],
            'ads' => [
                'active'     => (int) Db::value('SELECT COUNT(*) FROM advertisements WHERE is_active = 1 AND deleted_at IS NULL AND starts_at <= NOW() AND ends_at >= NOW()'),
                'impressions'=> (int) Db::value('SELECT COALESCE(SUM(impressions), 0) FROM advertisements WHERE deleted_at IS NULL'),
                'clicks'     => (int) Db::value('SELECT COALESCE(SUM(clicks), 0) FROM advertisements WHERE deleted_at IS NULL'),
            ],
            'series' => [
                'users'    => self::series("SELECT DATE(created_at) AS day, COUNT(*) AS value FROM users WHERE deleted_at IS NULL AND created_at >= {$since} GROUP BY DATE(created_at)", $days),
                'reports'  => self::series("SELECT DATE(created_at) AS day, COUNT(*) AS value FROM reports WHERE deleted_at IS NULL AND created_at >= {$since} GROUP BY DATE(created_at)", $days),
                'approved' => self::series("SELECT DATE(approved_at) AS day, COUNT(*) AS value FROM reports WHERE approved_at IS NOT NULL AND approved_at >= {$since} GROUP BY DATE(approved_at)", $days),
                'donations_amount' => self::series("SELECT DATE(verified_at) AS day, COALESCE(SUM(amount_toman), 0) AS value FROM donations WHERE status = 'verified' AND verified_at >= {$since} GROUP BY DATE(verified_at)", $days),
                'donations_count'  => self::series("SELECT DATE(verified_at) AS day, COUNT(*) AS value FROM donations WHERE status = 'verified' AND verified_at >= {$since} GROUP BY DATE(verified_at)", $days),
                'activity' => self::series("SELECT DATE(last_used_at) AS day, COUNT(DISTINCT user_id) AS value FROM user_sessions WHERE last_used_at >= {$since} GROUP BY DATE(last_used_at)", $days),
            ],
            'top_cities' => array_map(static fn (array $row): array => [
                'city'   => $row['city'],
                'count'  => (int) $row['total'],
            ], Db::all(
                "SELECT c.name AS city, COUNT(*) AS total
                 FROM reports r JOIN cities c ON c.id = r.city_id
                 WHERE r.deleted_at IS NULL AND r.created_at >= {$since}
                 GROUP BY c.id, c.name ORDER BY total DESC LIMIT 8"
            )),
            'reports_by_type' => Db::all(
                "SELECT report_type, COUNT(*) AS total FROM reports WHERE deleted_at IS NULL GROUP BY report_type"
            ),
            'reports_by_food' => Db::all(
                "SELECT food_category, COUNT(*) AS total FROM reports WHERE deleted_at IS NULL GROUP BY food_category"
            ),
        ];
    }

    /** @return array<int, array{day:string,value:int}> */
    private static function series(string $sql, int $days): array
    {
        $rows = Db::all($sql);
        $map = [];
        foreach ($rows as $row) {
            if ($row['day'] !== null) {
                $map[(string) $row['day']] = (int) $row['value'];
            }
        }

        $result = [];
        for ($i = $days - 1; $i >= 0; $i--) {
            $day = date('Y-m-d', strtotime("-{$i} days"));
            $result[] = ['day' => $day, 'value' => $map[$day] ?? 0];
        }

        return $result;
    }

    /** @return array<string, mixed> */
    public static function health(): array
    {
        $databaseOk = Db::ping();
        $uploads = NAZRIYAB_BACKEND . '/storage/uploads';
        $uploadBytes = self::directorySize($uploads);
        $free = @disk_free_space(NAZRIYAB_BACKEND);
        $total = @disk_total_space(NAZRIYAB_BACKEND);

        $lastErrors = [];
        try {
            $lastErrors = Db::all(
                "SELECT level, channel, message, created_at FROM system_logs
                 WHERE level IN ('error', 'critical') ORDER BY id DESC LIMIT 5"
            );
        } catch (\Throwable) {
        }

        return [
            'app' => [
                'environment' => Config::get('env'),
                'debug'       => Config::debug(),
                'php_version' => PHP_VERSION,
                'timezone'    => date_default_timezone_get(),
                'server_time' => date('Y-m-d H:i:s'),
                'api_version' => 'v1',
            ],
            'database' => [
                'connected' => $databaseOk,
                'latency_ms'=> null,
            ],
            'storage' => [
                'uploads_bytes' => $uploadBytes,
                'uploads_mb'    => round($uploadBytes / 1024 / 1024, 2),
                'disk_free_mb'  => $free !== false ? round($free / 1024 / 1024, 2) : null,
                'disk_total_mb' => $total !== false ? round($total / 1024 / 1024, 2) : null,
            ],
            'cron' => [
                'last_run' => SettingService::get('cron_last_run'),
            ],
            'recent_errors' => $lastErrors,
        ];
    }

    private static function directorySize(string $directory): int
    {
        if (!is_dir($directory)) {
            return 0;
        }

        $size = 0;
        try {
            $iterator = new \RecursiveIteratorIterator(
                new \RecursiveDirectoryIterator($directory, \FilesystemIterator::SKIP_DOTS)
            );
            foreach ($iterator as $file) {
                if ($file->isFile()) {
                    $size += $file->getSize();
                }
            }
        } catch (\Throwable) {
            return $size;
        }

        return $size;
    }
}

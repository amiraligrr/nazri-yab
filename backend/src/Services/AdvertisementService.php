<?php

declare(strict_types=1);

namespace NazriYab\Services;

use NazriYab\Core\Config;
use NazriYab\Core\Db;
use NazriYab\Core\HttpException;
use NazriYab\Core\Request;
use NazriYab\Support\Presenter;

final class AdvertisementService
{
    /** @return array<int, array<string, mixed>> */
    public static function active(string $placement, int $limit = 3): array
    {
        if (!SettingService::bool('ads_enabled', true)) {
            return [];
        }

        $allowed = ['landing', 'web_home', 'web_support', 'app_home', 'app_support'];
        if (!in_array($placement, $allowed, true)) {
            return [];
        }

        $limit = max(1, min(10, $limit));
        $rows = Db::all(
            "SELECT * FROM advertisements
             WHERE placement = ? AND is_active = 1 AND deleted_at IS NULL
               AND starts_at <= NOW() AND ends_at >= NOW()
             ORDER BY id DESC LIMIT {$limit}",
            [$placement]
        );

        return array_map(static fn (array $row): array => Presenter::advertisement($row), $rows);
    }

    public static function findActive(int $adId): ?array
    {
        return Db::one(
            'SELECT * FROM advertisements WHERE id = ? AND is_active = 1 AND deleted_at IS NULL
             AND starts_at <= NOW() AND ends_at >= NOW() LIMIT 1',
            [$adId]
        );
    }

    public static function track(int $adId, string $event, Request $request): void
    {
        if (!in_array($event, ['impression', 'click'], true)) {
            throw new HttpException(422, 'INVALID_EVENT', 'نوع رویداد معتبر نیست.');
        }

        $ad = self::findActive($adId);
        if ($ad === null) {
            throw new HttpException(404, 'AD_NOT_FOUND', 'تبلیغ فعال پیدا نشد.');
        }

        $visitor = hash_hmac('sha256', ($request->ip ?? '') . '|' . ($request->userAgent ?? ''), Config::appKey());
        $window = $event === 'impression' ? 'CURDATE()' : 'DATE_SUB(NOW(), INTERVAL 1 HOUR)';

        $already = Db::value(
            "SELECT 1 FROM ad_events WHERE ad_id = ? AND event = ? AND visitor_hash = ? AND created_at >= {$window} LIMIT 1",
            [$adId, $event, $visitor]
        );

        if ($already !== null) {
            return;
        }

        Db::transaction(static function () use ($adId, $event, $visitor, $request): void {
            Db::insert(
                'INSERT INTO ad_events (ad_id, event, user_id, visitor_hash, created_at) VALUES (?, ?, ?, ?, NOW())',
                [$adId, $event, $request->user['id'] ?? null, $visitor]
            );
            $column = $event === 'impression' ? 'impressions' : 'clicks';
            Db::run("UPDATE advertisements SET {$column} = {$column} + 1 WHERE id = ?", [$adId]);
        });
    }

    public static function imagePath(int $adId): ?string
    {
        $path = Db::value('SELECT image_path FROM advertisements WHERE id = ? AND deleted_at IS NULL', [$adId]);

        return $path === null ? null : (string) $path;
    }
}

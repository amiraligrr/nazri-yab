<?php

declare(strict_types=1);

namespace NazriYab\Services;

use NazriYab\Core\Db;
use NazriYab\Core\HttpException;
use NazriYab\Core\Log;
use NazriYab\Core\Paginator;
use NazriYab\Core\Request;
use NazriYab\Support\Geo;
use NazriYab\Support\Ids;
use NazriYab\Support\Presenter;

final class ReportService
{
    /**
     * @param array<string, mixed> $data
     * @param array<string, mixed> $user
     * @return array<string, mixed>
     */
    public static function create(array $data, array $user, Request $request): array
    {
        self::assertCity($data);
        self::assertWindow($data);
        self::assertGeo((float) $data['latitude'], (float) $data['longitude']);
        self::assertDailyLimit((int) $user['id']);

        $duplicate = Db::one(
            'SELECT public_id FROM reports
             WHERE user_id = ?
               AND ABS(latitude - ?) < 0.0005
               AND ABS(longitude - ?) < 0.0005
               AND created_at > DATE_SUB(NOW(), INTERVAL 24 HOUR)
               AND status IN ("pending", "approved", "needs_revision")
             LIMIT 1',
            [$user['id'], $data['latitude'], $data['longitude']]
        );
        if ($duplicate !== null) {
            throw new HttpException(
                409,
                'DUPLICATE_REPORT',
                'گزارشی مشابه از شما در ۲۴ ساعت گذشته ثبت شده است.',
                null,
                'گزارش قبلی: ' . $duplicate['public_id']
            );
        }

        $moderation = self::moderate($data, (int) $user['id']);
        if ($moderation['action'] === 'blocked') {
            throw new HttpException(422, 'CONTENT_NOT_ALLOWED', ModerationService::CONTENT_ERROR_MESSAGE);
        }

        $publicId = self::newPublicId();
        $startsAt = self::normalizeDateTime((string) $data['starts_at']);
        $endsAt = self::normalizeDateTime((string) $data['ends_at']);

        $reportId = Db::transaction(static function () use ($data, $user, $publicId, $startsAt, $endsAt, $moderation): int {
            $reportId = Db::insert(
                'INSERT INTO reports
                    (public_id, user_id, report_type, ownership, title, menu, food_category, description,
                     province_id, city_id, address, latitude, longitude, starts_at, ends_at,
                     status, moderation_status, moderation_summary, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "pending", ?, ?, NOW(), NOW())',
                [
                    $publicId,
                    $user['id'],
                    $data['report_type'],
                    $data['ownership'],
                    $data['title'],
                    $data['menu'],
                    $data['food_category'],
                    $data['description'] ?? null,
                    $data['province_id'],
                    $data['city_id'],
                    $data['address'],
                    $data['latitude'],
                    $data['longitude'],
                    $startsAt,
                    $endsAt,
                    $moderation['action'] === 'flagged' ? 'flagged' : 'clean',
                    $moderation['summary'] !== '' ? mb_substr('بررسی خودکار: ' . $moderation['summary'], 0, 500) : null,
                ]
            );

            self::history($reportId, null, 'pending', 'user', (int) $user['id'], null);

            return $reportId;
        });

        Log::info('reports', 'Report created.', ['report_id' => $reportId, 'user_id' => $user['id'], 'moderation' => $moderation['action']]);

        return self::detailForOwner((int) $user['id'], $publicId);
    }

    /**
     * @param array<string, mixed> $data
     * @param array<string, mixed> $user
     * @return array<string, mixed>
     */
    public static function update(string $publicId, array $data, array $user): array
    {
        $report = self::findByPublicId($publicId);
        if ($report === null || (int) $report['user_id'] !== (int) $user['id']) {
            throw new HttpException(404, 'REPORT_NOT_FOUND', 'گزارش پیدا نشد.');
        }

        if (!in_array($report['status'], ['pending', 'needs_revision'], true)) {
            throw new HttpException(409, 'REPORT_LOCKED', 'این گزارش در وضعیت فعلی قابل ویرایش نیست.');
        }

        $merged = array_merge($report, $data);
        self::assertCity($merged);
        self::assertWindow($merged);
        self::assertGeo((float) $merged['latitude'], (float) $merged['longitude']);

        $moderation = self::moderate($merged, (int) $user['id']);
        if ($moderation['action'] === 'blocked') {
            throw new HttpException(422, 'CONTENT_NOT_ALLOWED', ModerationService::CONTENT_ERROR_MESSAGE);
        }

        $fields = [];
        $params = [];
        foreach (['report_type', 'ownership', 'title', 'menu', 'food_category', 'description', 'province_id', 'city_id', 'address', 'latitude', 'longitude'] as $field) {
            if (array_key_exists($field, $data)) {
                $fields[] = "{$field} = ?";
                $params[] = $data[$field];
            }
        }

        if (isset($data['starts_at'])) {
            $fields[] = 'starts_at = ?';
            $params[] = self::normalizeDateTime((string) $data['starts_at']);
        }
        if (isset($data['ends_at'])) {
            $fields[] = 'ends_at = ?';
            $params[] = self::normalizeDateTime((string) $data['ends_at']);
        }

        $fields[] = 'status = ?';
        $params[] = 'pending';
        $fields[] = 'moderation_status = ?';
        $params[] = $moderation['action'] === 'flagged' ? 'flagged' : 'clean';
        $fields[] = 'moderation_summary = ?';
        $params[] = $moderation['summary'] !== '' ? mb_substr('بررسی خودکار: ' . $moderation['summary'], 0, 500) : null;
        $fields[] = 'rejection_reason = NULL';
        $fields[] = 'updated_at = NOW()';
        $params[] = $report['id'];

        Db::transaction(static function () use ($fields, $params, $report): void {
            Db::run('UPDATE reports SET ' . implode(', ', $fields) . ' WHERE id = ?', $params);
            if ($report['status'] !== 'pending') {
                self::history((int) $report['id'], (string) $report['status'], 'pending', 'user', (int) $report['user_id'], 'ویرایش توسط کاربر');
            }
        });

        return self::detailForOwner((int) $user['id'], $publicId);
    }

    /**
     * @return array{items:array<int,array<string,mixed>>,meta:array<string,mixed>}
     */
    public static function publicSearch(Request $request, bool $mapMode = false): array
    {
        $perPage = $mapMode ? 500 : 20;
        $pagination = Paginator::params($request, $perPage, $mapMode ? 500 : 50);
        $page = $pagination['page'];
        $limit = $pagination['per_page'];
        $offset = $pagination['offset'];

        $where = [
            "r.status = 'approved'",
            'r.deleted_at IS NULL',
            'r.closed_at IS NULL',
            'r.starts_at <= NOW()',
            'r.ends_at >= NOW()',
        ];
        $whereParams = [];

        $cityId = (int) $request->input('city_id', 0);
        if ($cityId > 0) {
            $where[] = 'r.city_id = ?';
            $whereParams[] = $cityId;
        }

        $provinceId = (int) $request->input('province_id', 0);
        if ($provinceId > 0) {
            $where[] = 'r.province_id = ?';
            $whereParams[] = $provinceId;
        }

        $type = (string) $request->input('report_type', '');
        if (in_array($type, ['nazri', 'mokeb', 'salavati', 'other'], true)) {
            $where[] = 'r.report_type = ?';
            $whereParams[] = $type;
        }

        $food = (string) $request->input('food_category', '');
        if (in_array($food, ['hot_meal', 'breakfast', 'dessert', 'drink', 'other'], true)) {
            $where[] = 'r.food_category = ?';
            $whereParams[] = $food;
        }

        $query = trim((string) $request->input('q', ''));
        if ($query !== '') {
            $query = mb_substr(preg_replace('/[%_\\\\]/u', '', $query) ?? '', 0, 80);
            if ($query !== '') {
                $where[] = '(r.title LIKE ? OR r.menu LIKE ? OR r.address LIKE ?)';
                $like = '%' . $query . '%';
                array_push($whereParams, $like, $like, $like);
            }
        }

        $lat = filter_var($request->input('lat'), FILTER_VALIDATE_FLOAT);
        $lng = filter_var($request->input('lng'), FILTER_VALIDATE_FLOAT);
        $radius = filter_var($request->input('radius_km'), FILTER_VALIDATE_FLOAT);
        $hasLocation = $lat !== false && $lng !== false && Geo::inIran((float) $lat, (float) $lng);
        $distanceExpr = null;
        $radiusKm = 0.0;

        if ($hasLocation) {
            $radiusKm = $radius !== false ? min(100.0, max(0.5, (float) $radius)) : 10.0;
            $distanceExpr = Geo::distanceSql('r.latitude', 'r.longitude');
            $box = Geo::boundingBox((float) $lat, (float) $lng, $radiusKm);
            $where[] = 'r.latitude BETWEEN ? AND ?';
            $where[] = 'r.longitude BETWEEN ? AND ?';
            array_push($whereParams, $box['min_lat'], $box['max_lat'], $box['min_lng'], $box['max_lng']);
        }

        $baseFrom = 'FROM reports r
            JOIN cities c ON c.id = r.city_id
            JOIN provinces p ON p.id = r.province_id';

        $whereSql = implode(' AND ', $where);

        $countSql = "SELECT COUNT(*) {$baseFrom} WHERE {$whereSql}";
        $countParams = $whereParams;
        if ($distanceExpr !== null) {
            $countSql = "SELECT COUNT(*) FROM (SELECT r.id, {$distanceExpr} AS distance_km {$baseFrom} WHERE {$whereSql} HAVING distance_km <= ?) AS nearby";
            $countParams = array_merge([$lat, $lng, $lat], $whereParams, [$radiusKm]);
        }
        $total = (int) Db::value($countSql, $countParams);

        $select = "SELECT r.public_id, r.id, r.title, r.menu, r.report_type, r.food_category,
                          r.address, r.latitude, r.longitude, r.starts_at, r.ends_at,
                          c.name AS city_name, p.name AS province_name";
        $rowParams = [];

        if ($distanceExpr !== null) {
            $select .= ", {$distanceExpr} AS distance_km";
            $rowParams = [(float) $lat, (float) $lng, (float) $lat];
        }

        $select .= " {$baseFrom} WHERE {$whereSql}";
        $rowParams = array_merge($rowParams, $whereParams);

        if ($distanceExpr !== null) {
            $select .= ' HAVING distance_km <= ?';
            $rowParams[] = $radiusKm;
            $select .= ' ORDER BY distance_km ASC';
        } else {
            $select .= ' ORDER BY (r.created_at >= DATE_SUB(NOW(), INTERVAL 48 HOUR)) DESC, r.created_at DESC';
        }

        $select .= ' LIMIT ' . (int) $limit . ' OFFSET ' . (int) $offset;
        $rows = Db::all($select, $rowParams);

        $firstImages = self::firstImages(array_map(static fn (array $row): int => (int) $row['id'], $rows));
        $items = array_map(static function (array $row) use ($firstImages): array {
            $imageId = $firstImages[(int) $row['id']] ?? null;

            return Presenter::reportSummary($row, $imageId);
        }, $rows);

        return [
            'items' => $items,
            'meta'  => [
                'pagination' => Paginator::meta($total, $page, $limit),
                'map_mode'   => $mapMode,
                'radius_km'  => $distanceExpr !== null ? $radiusKm : null,
            ],
        ];
    }

    /** @return array<string, mixed> */
    public static function publicDetail(string $publicId): array
    {
        $publicId = Ids::normalizePublicId($publicId);
        $report = Db::one(
            'SELECT r.*, c.name AS city_name, p.name AS province_name
             FROM reports r
             JOIN cities c ON c.id = r.city_id
             JOIN provinces p ON p.id = r.province_id
             WHERE r.public_id = ? AND r.status = "approved" AND r.deleted_at IS NULL
               AND r.closed_at IS NULL AND r.starts_at <= NOW() AND r.ends_at >= NOW()
             LIMIT 1',
            [$publicId]
        );

        if ($report === null) {
            throw new HttpException(404, 'REPORT_NOT_FOUND', 'این نذری پیدا نشد یا فعالیت آن پایان یافته است.');
        }

        Db::run('UPDATE reports SET view_count = view_count + 1 WHERE id = ?', [$report['id']]);
        $report['view_count'] = (int) $report['view_count'] + 1;

        return Presenter::reportDetail($report, self::images((int) $report['id']));
    }

    /** @return array<int, array<string, mixed>> */
    public static function images(int $reportId): array
    {
        return Db::all(
            'SELECT id, mime, width, height FROM report_images WHERE report_id = ? ORDER BY sort_order, id',
            [$reportId]
        );
    }

    /** @return array<int, int> */
    private static function firstImages(array $reportIds): array
    {
        if ($reportIds === []) {
            return [];
        }

        $placeholders = implode(',', array_fill(0, count($reportIds), '?'));
        $rows = Db::all(
            "SELECT report_id, MIN(id) AS image_id FROM report_images WHERE report_id IN ({$placeholders}) GROUP BY report_id",
            $reportIds
        );

        $map = [];
        foreach ($rows as $row) {
            $map[(int) $row['report_id']] = (int) $row['image_id'];
        }

        return $map;
    }

    /** @return array<string, mixed> */
    public static function detailForOwner(int $userId, string $publicId): array
    {
        $publicId = Ids::normalizePublicId($publicId);
        $report = Db::one(
            'SELECT r.*, c.name AS city_name, p.name AS province_name
             FROM reports r
             JOIN cities c ON c.id = r.city_id
             JOIN provinces p ON p.id = r.province_id
             WHERE r.public_id = ? AND r.user_id = ? AND r.deleted_at IS NULL',
            [$publicId, $userId]
        );

        if ($report === null) {
            throw new HttpException(404, 'REPORT_NOT_FOUND', 'گزارش پیدا نشد.');
        }

        $detail = Presenter::reportDetail($report, self::images((int) $report['id']));
        $detail['rejection_reason'] = $report['rejection_reason'];
        $detail['moderation_status'] = $report['moderation_status'];
        $detail['history'] = self::historyForReport((int) $report['id']);
        $detail['closure_request'] = Db::one(
            'SELECT public_id, status, created_at, reviewed_at, review_note FROM report_closure_requests
             WHERE report_id = ? ORDER BY id DESC LIMIT 1',
            [$report['id']]
        );

        return $detail;
    }

    /**
     * @param array<string, mixed> $user
     * @return array{items:array<int,array<string,mixed>>,meta:array<string,mixed>}
     */
    public static function ownerList(int $userId, Request $request): array
    {
        $pagination = Paginator::params($request, 20, 50);
        $where = ['user_id = ?', 'deleted_at IS NULL'];
        $params = [$userId];

        $status = (string) $request->input('status', '');
        if (in_array($status, ['pending', 'approved', 'rejected', 'needs_revision', 'expired'], true)) {
            $where[] = 'status = ?';
            $params[] = $status;
        }

        $whereSql = implode(' AND ', $where);
        $total = (int) Db::value("SELECT COUNT(*) FROM reports WHERE {$whereSql}", $params);
        $rows = Db::all(
            "SELECT * FROM reports WHERE {$whereSql} ORDER BY created_at DESC LIMIT {$pagination['per_page']} OFFSET {$pagination['offset']}",
            $params
        );

        $ids = array_map(static fn (array $row): int => (int) $row['id'], $rows);
        $images = self::firstImages($ids);
        $items = [];
        foreach ($rows as $row) {
            $imagesForReport = self::images((int) $row['id']);
            $detail = Presenter::reportDetail($row, $imagesForReport);
            $detail['rejection_reason'] = $row['rejection_reason'];
            $detail['moderation_status'] = $row['moderation_status'];
            $items[] = $detail;
        }

        return [
            'items' => $items,
            'meta'  => ['pagination' => Paginator::meta($total, $pagination['page'], $pagination['per_page'])],
        ];
    }

    public static function ownerCounts(int $userId): array
    {
        $rows = Db::all(
            'SELECT status, COUNT(*) AS total FROM reports WHERE user_id = ? AND deleted_at IS NULL GROUP BY status',
            [$userId]
        );
        $counts = ['pending' => 0, 'approved' => 0, 'rejected' => 0, 'needs_revision' => 0, 'expired' => 0, 'total' => 0];
        foreach ($rows as $row) {
            $counts[(string) $row['status']] = (int) $row['total'];
            $counts['total'] += (int) $row['total'];
        }

        return $counts;
    }

    /** @param array<string, mixed> $user */
    public static function requestClosure(string $publicId, array $user, ?string $reason): array
    {
        $publicId = Ids::normalizePublicId($publicId);
        $report = self::findByPublicId($publicId);
        if ($report === null || $report['status'] !== 'approved') {
            throw new HttpException(404, 'REPORT_NOT_FOUND', 'این نذری فعال پیدا نشد.');
        }

        if ($reason !== null && trim($reason) !== '') {
            $check = ModerationService::check($reason);
            if ($check['action'] === 'blocked') {
                throw new HttpException(422, 'CONTENT_NOT_ALLOWED', ModerationService::CONTENT_ERROR_MESSAGE);
            }
        }

        $pending = Db::value(
            'SELECT 1 FROM report_closure_requests WHERE report_id = ? AND user_id = ? AND status = "pending" LIMIT 1',
            [$report['id'], $user['id']]
        );
        if ($pending !== null) {
            throw new HttpException(409, 'CLOSURE_ALREADY_REQUESTED', 'شما قبلاً برای این محل گزارش پایان فعالیت ثبت کرده‌اید.');
        }

        $requestId = Ids::publicId();
        $id = Db::insert(
            'INSERT INTO report_closure_requests (public_id, report_id, user_id, reason, status, created_at)
             VALUES (?, ?, ?, ?, "pending", NOW())',
            [$requestId, $report['id'], $user['id'], $reason !== null ? mb_substr(trim($reason), 0, 500) : null]
        );

        Log::info('reports', 'Closure request created.', ['report_id' => $report['id'], 'user_id' => $user['id']]);

        return ['public_id' => $requestId, 'status' => 'pending', 'created_at' => date('Y-m-d H:i:s')];
    }

    public static function findByPublicId(string $publicId): ?array
    {
        return Db::one('SELECT * FROM reports WHERE public_id = ? AND deleted_at IS NULL', [Ids::normalizePublicId($publicId)]);
    }

    public static function expireDue(): int
    {
        $ids = Db::all(
            'SELECT id, status FROM reports WHERE status = "approved" AND ends_at < NOW() AND deleted_at IS NULL LIMIT 500'
        );
        if ($ids === []) {
            return 0;
        }

        $idsList = array_map(static fn (array $row): int => (int) $row['id'], $ids);
        $placeholders = implode(',', array_fill(0, count($idsList), '?'));

        Db::transaction(static function () use ($idsList, $placeholders): void {
            Db::run(
                "UPDATE reports SET status = 'expired', updated_at = NOW() WHERE id IN ({$placeholders})",
                $idsList
            );
            foreach ($idsList as $id) {
                self::history($id, 'approved', 'expired', 'system', null, 'پایان زمان فعالیت');
            }
        });

        return count($idsList);
    }

    public static function historyForReport(int $reportId): array
    {
        return Db::all(
            'SELECT from_status, to_status, actor_type, reason, created_at
             FROM report_status_history WHERE report_id = ? ORDER BY id DESC',
            [$reportId]
        );
    }

    public static function history(int $reportId, ?string $from, string $to, string $actorType, ?int $actorId, ?string $reason): void
    {
        Db::insert(
            'INSERT INTO report_status_history (report_id, from_status, to_status, actor_type, actor_id, reason, created_at)
             VALUES (?, ?, ?, ?, ?, ?, NOW())',
            [$reportId, $from, $to, $actorType, $actorId, $reason !== null ? mb_substr($reason, 0, 500) : null]
        );
    }

    private static function newPublicId(): string
    {
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $id = Ids::publicId();
            if (Db::value('SELECT 1 FROM reports WHERE public_id = ?', [$id]) === null) {
                return $id;
            }
        }

        throw new HttpException(500, 'ID_GENERATION_FAILED', 'ثبت گزارش ممکن نشد. دوباره تلاش کنید.');
    }

    /** @param array<string, mixed> $data */
    private static function assertCity(array $data): void
    {
        $city = Db::one(
            'SELECT c.id, c.province_id FROM cities c JOIN provinces p ON p.id = c.province_id
             WHERE c.id = ? AND c.is_active = 1 AND p.is_active = 1',
            [$data['city_id']]
        );

        if ($city === null || (int) $city['province_id'] !== (int) $data['province_id']) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'اطلاعات وارد شده معتبر نیست.', [
                'city_id' => 'شهر انتخاب‌شده با استان هم‌خوانی ندارد.',
            ]);
        }
    }

    /** @param array<string, mixed> $data */
    private static function assertWindow(array $data): void
    {
        $start = strtotime(self::normalizeDateTime((string) $data['starts_at']));
        $end = strtotime(self::normalizeDateTime((string) $data['ends_at']));
        $now = time();

        if ($start === false || $end === false) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'تاریخ یا ساعت معتبر نیست.');
        }

        if ($end <= $start) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'اطلاعات وارد شده معتبر نیست.', [
                'ends_at' => 'زمان پایان باید بعد از زمان شروع باشد.',
            ]);
        }

        if ($start < $now - 3 * 86400) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'اطلاعات وارد شده معتبر نیست.', [
                'starts_at' => 'تاریخ شروع نمی‌تواند بیش از ۳ روز قبل باشد.',
            ]);
        }

        if ($start > $now + SettingService::int('report_max_days_ahead', 30) * 86400) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'اطلاعات وارد شده معتبر نیست.', [
                'starts_at' => 'تاریخ شروع بیش از حد دور است.',
            ]);
        }

        $maxDuration = SettingService::int('report_max_duration_days', 14);
        if (($end - $start) > $maxDuration * 86400) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'اطلاعات وارد شده معتبر نیست.', [
                'ends_at' => 'مدت فعالیت نمی‌تواند بیشتر از ' . $maxDuration . ' روز باشد.',
            ]);
        }

        if ($end < $now) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'اطلاعات وارد شده معتبر نیست.', [
                'ends_at' => 'زمان پایان فعالیت گذشته است.',
            ]);
        }
    }

    private static function assertGeo(float $lat, float $lng): void
    {
        if (!Geo::inIran($lat, $lng)) {
            throw new HttpException(422, 'OUT_OF_BOUNDS', 'موقعیت انتخاب‌شده باید داخل ایران باشد.');
        }
    }

    private static function assertDailyLimit(int $userId): void
    {
        $limit = SettingService::int('reports_per_day', 10);
        if ($limit <= 0) {
            return;
        }

        $count = (int) Db::value(
            'SELECT COUNT(*) FROM reports WHERE user_id = ? AND created_at >= CURDATE()',
            [$userId]
        );

        if ($count >= $limit) {
            throw new HttpException(429, 'DAILY_REPORT_LIMIT', 'سقف ثبت گزارش روزانه شما تکمیل شده است. فردا دوباره تلاش کنید.');
        }
    }

    /**
     * @param array<string, mixed> $data
     * @return array{action:string,summary:string}
     */
    private static function moderate(array $data, int $userId): array
    {
        $result = ModerationService::checkFields('report', [
            'title'       => $data['title'] ?? null,
            'menu'        => $data['menu'] ?? null,
            'description' => $data['description'] ?? null,
            'address'     => $data['address'] ?? null,
        ], $userId);

        return ['action' => $result['action'], 'summary' => $result['summary']];
    }

    private static function normalizeDateTime(string $value): string
    {
        $timestamp = strtotime($value);

        return $timestamp !== false ? date('Y-m-d H:i:s', $timestamp) : $value;
    }
}

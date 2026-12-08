<?php

declare(strict_types=1);

namespace NazriYab\Controllers\Admin;

use NazriYab\Core\Db;
use NazriYab\Core\HttpException;
use NazriYab\Core\Paginator;
use NazriYab\Core\Request;
use NazriYab\Core\Response;
use NazriYab\Core\Validator;
use NazriYab\Services\AuditService;
use NazriYab\Services\ModerationService;
use NazriYab\Services\UploadService;

final class AdminAdController
{
    public static function index(Request $request): Response
    {
        $pagination = Paginator::params($request, 20, 100);
        $total = (int) Db::value('SELECT COUNT(*) FROM advertisements WHERE deleted_at IS NULL');
        $rows = Db::all(
            "SELECT * FROM advertisements WHERE deleted_at IS NULL ORDER BY id DESC
             LIMIT {$pagination['per_page']} OFFSET {$pagination['offset']}"
        );

        return Response::ok(array_map([self::class, 'present'], $rows), [
            'pagination' => Paginator::meta($total, $pagination['page'], $pagination['per_page']),
        ]);
    }

    public static function store(Request $request): Response
    {
        $data = self::validatePayload($request, true);
        $file = $request->file('image');
        if ($file === null) {
            throw new HttpException(422, 'UPLOAD_REQUIRED', 'تصویر بنر الزامی است.');
        }

        self::moderate($request, (string) $data['title']);
        $stored = UploadService::storeAdImage($file);

        $id = Db::insert(
            'INSERT INTO advertisements
                (title, image_path, target_url, placement, starts_at, ends_at, is_active, created_by, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())',
            [
                $data['title'],
                $stored['path'],
                $data['target_url'] ?? null,
                $data['placement'],
                $data['starts_at'],
                $data['ends_at'],
                $data['is_active'] ?? 1,
                $request->admin['id'],
            ]
        );

        AuditService::record((int) $request->admin['id'], 'ad.created', 'advertisement', (string) $id, null, $data, $request);

        return Response::ok(self::present(self::find($id)), null, 201);
    }

    public static function update(Request $request): Response
    {
        $ad = self::find((int) ($request->params['id'] ?? 0));
        $data = self::validatePayload($request, false);

        if ($data === []) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'تغییری ارسال نشده است.');
        }

        if (isset($data['title'])) {
            self::moderate($request, (string) $data['title']);
        }

        $fields = [];
        $params = [];
        foreach (['title', 'target_url', 'placement', 'starts_at', 'ends_at', 'is_active'] as $field) {
            if (array_key_exists($field, $data)) {
                $fields[] = "{$field} = ?";
                $params[] = $data[$field];
            }
        }
        $fields[] = 'updated_at = NOW()';
        $params[] = $ad['id'];
        Db::run('UPDATE advertisements SET ' . implode(', ', $fields) . ' WHERE id = ?', $params);

        AuditService::record((int) $request->admin['id'], 'ad.updated', 'advertisement', (string) $ad['id'], $ad, $data, $request);

        return Response::ok(self::present(self::find((int) $ad['id'])));
    }

    public static function replaceImage(Request $request): Response
    {
        $ad = self::find((int) ($request->params['id'] ?? 0));
        $file = $request->file('image');
        if ($file === null) {
            throw new HttpException(422, 'UPLOAD_REQUIRED', 'تصویر جدید را انتخاب کنید.');
        }

        $stored = UploadService::storeAdImage($file);
        Db::run('UPDATE advertisements SET image_path = ?, updated_at = NOW() WHERE id = ?', [$stored['path'], $ad['id']]);
        UploadService::delete((string) $ad['image_path']);

        AuditService::record((int) $request->admin['id'], 'ad.image_replaced', 'advertisement', (string) $ad['id'], null, null, $request);

        return Response::ok(self::present(self::find((int) $ad['id'])));
    }

    public static function destroy(Request $request): Response
    {
        $ad = self::find((int) ($request->params['id'] ?? 0));
        Db::run('UPDATE advertisements SET deleted_at = NOW(), is_active = 0 WHERE id = ?', [$ad['id']]);
        AuditService::record((int) $request->admin['id'], 'ad.deleted', 'advertisement', (string) $ad['id'], $ad, null, $request);

        return Response::ok(['deleted' => true]);
    }

    public static function stats(Request $request): Response
    {
        $ad = self::find((int) ($request->params['id'] ?? 0));
        $days = max(7, min(90, (int) $request->input('range', 30)));
        $rows = Db::all(
            "SELECT DATE(created_at) AS day, event, COUNT(*) AS total
             FROM ad_events WHERE ad_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL {$days} DAY)
             GROUP BY DATE(created_at), event",
            [$ad['id']]
        );

        $series = [];
        for ($i = $days - 1; $i >= 0; $i--) {
            $day = date('Y-m-d', strtotime("-{$i} days"));
            $series[$day] = ['day' => $day, 'impressions' => 0, 'clicks' => 0];
        }
        foreach ($rows as $row) {
            $day = (string) $row['day'];
            if (isset($series[$day])) {
                $series[$day][$row['event'] === 'click' ? 'clicks' : 'impressions'] = (int) $row['total'];
            }
        }

        return Response::ok([
            'ad' => self::present($ad),
            'series' => array_values($series),
            'ctr' => (int) $ad['impressions'] > 0
                ? round((int) $ad['clicks'] / (int) $ad['impressions'] * 100, 2)
                : 0.0,
        ]);
    }

    public static function image(Request $request): Response
    {
        $ad = self::find((int) ($request->params['id'] ?? 0), true);
        $absolute = UploadService::absolutePath((string) $ad['image_path']);
        if ($absolute === null) {
            throw new HttpException(404, 'AD_NOT_FOUND', 'تصویر تبلیغ پیدا نشد.');
        }

        UploadService::serve($absolute);

        return Response::noContent();
    }

    /** @return array<string, mixed> */
    private static function validatePayload(Request $request, bool $creating): array
    {
        $required = $creating ? 'required' : 'sometimes';
        $data = Validator::validate($request->body(), [
            'title'      => "{$required}|string|min:2|max:100",
            'target_url' => 'nullable|url|max:500',
            'placement'  => "{$required}|string|in:landing,web_home,web_support,app_home,app_support",
            'starts_at'  => "{$required}|string|date_format:Y-m-d H:i",
            'ends_at'    => "{$required}|string|date_format:Y-m-d H:i",
            'is_active'  => 'nullable|boolean',
        ], [
            'title' => 'عنوان', 'target_url' => 'لینک مقصد', 'placement' => 'جایگاه',
            'starts_at' => 'زمان شروع', 'ends_at' => 'زمان پایان',
        ]);

        $start = $data['starts_at'] ?? ($request->string('starts_at') ?? null);
        $end = $data['ends_at'] ?? ($request->string('ends_at') ?? null);
        if ($start !== null && $end !== null && strtotime($end) <= strtotime($start)) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'زمان پایان باید بعد از شروع باشد.', [
                'ends_at' => 'زمان پایان معتبر نیست.',
            ]);
        }

        if ($data['target_url'] === '') {
            $data['target_url'] = null;
        }

        return $data;
    }

    /** @param array<string, mixed> $ad */
    private static function moderate(Request $request, string $title): void
    {
        $result = ModerationService::checkFields('advertisement', ['title' => $title], null, (int) $request->admin['id']);
        if ($result['action'] === 'blocked') {
            throw new HttpException(422, 'CONTENT_NOT_ALLOWED', ModerationService::CONTENT_ERROR_MESSAGE);
        }
    }

    /** @return array<string, mixed> */
    private static function find(int $id, bool $withDeleted = false): array
    {
        $sql = 'SELECT * FROM advertisements WHERE id = ?';
        if (!$withDeleted) {
            $sql .= ' AND deleted_at IS NULL';
        }
        $ad = Db::one($sql, [$id]);
        if ($ad === null) {
            throw new HttpException(404, 'AD_NOT_FOUND', 'تبلیغ پیدا نشد.');
        }

        return $ad;
    }

    /** @param array<string, mixed> $row */
    public static function present(array $row): array
    {
        return [
            'id'          => (int) $row['id'],
            'title'       => $row['title'],
            'image_url'   => '/api/v1/admin/ads/' . $row['id'] . '/image',
            'public_image_url' => '/api/v1/ads/' . $row['id'] . '/image',
            'target_url'  => $row['target_url'],
            'placement'   => $row['placement'],
            'starts_at'   => $row['starts_at'],
            'ends_at'     => $row['ends_at'],
            'is_active'   => (bool) $row['is_active'],
            'impressions' => (int) $row['impressions'],
            'clicks'      => (int) $row['clicks'],
            'created_at'  => $row['created_at'],
        ];
    }
}

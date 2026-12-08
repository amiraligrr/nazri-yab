<?php

declare(strict_types=1);

namespace NazriYab\Controllers;

use NazriYab\Core\Db;
use NazriYab\Core\HttpException;
use NazriYab\Core\Request;
use NazriYab\Core\Response;
use NazriYab\Core\Validator;
use NazriYab\Services\IdempotencyService;
use NazriYab\Services\ReportService;
use NazriYab\Services\UploadService;
use NazriYab\Support\Ids;

final class ReportController
{
    /** @return array<string, string> */
    public static function rules(bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';
        $rules = [
            'report_type'   => "{$required}|string|in:nazri,mokeb,salavati,other",
            'ownership'     => "{$required}|string|in:own,not_own,unsure",
            'title'         => "{$required}|string|min:3|max:120",
            'menu'          => "{$required}|string|min:2|max:160",
            'food_category' => "{$required}|string|in:hot_meal,breakfast,dessert,drink,other",
            'description'   => 'nullable|string|max:1000',
            'province_id'   => "{$required}|integer|exists:provinces,id",
            'city_id'       => "{$required}|integer|exists:cities,id",
            'address'       => "{$required}|string|min:5|max:255",
            'latitude'      => "{$required}|numeric|lat",
            'longitude'     => "{$required}|numeric|lng",
            'starts_at'     => "{$required}|string|date_format:Y-m-d H:i",
            'ends_at'       => "{$required}|string|date_format:Y-m-d H:i",
        ];

        return $rules;
    }

    /** @return array<string, string> */
    public static function labels(): array
    {
        return [
            'report_type'   => 'نوع محل',
            'ownership'     => 'وضعیت مالکیت',
            'title'         => 'عنوان محل',
            'menu'          => 'نوع غذا',
            'food_category' => 'دسته غذا',
            'description'   => 'توضیحات',
            'province_id'   => 'استان',
            'city_id'       => 'شهر',
            'address'       => 'آدرس',
            'latitude'      => 'عرض جغرافیایی',
            'longitude'     => 'طول جغرافیایی',
            'starts_at'     => 'زمان شروع',
            'ends_at'       => 'زمان پایان',
        ];
    }

    public static function index(Request $request): Response
    {
        $result = ReportService::publicSearch($request, false);

        return Response::ok($result['items'], $result['meta']);
    }

    public static function map(Request $request): Response
    {
        $result = ReportService::publicSearch($request, true);

        return Response::ok($result['items'], $result['meta']);
    }

    public static function show(Request $request): Response
    {
        return Response::ok(ReportService::publicDetail((string) ($request->params['public_id'] ?? '')));
    }

    public static function image(Request $request): Response
    {
        $publicId = Ids::normalizePublicId((string) ($request->params['public_id'] ?? ''));
        $imageId = (int) ($request->params['image_id'] ?? 0);

        $report = ReportService::findByPublicId($publicId);
        if ($report === null) {
            throw new HttpException(404, 'IMAGE_NOT_FOUND', 'تصویر پیدا نشد.');
        }

        $image = Db::one('SELECT * FROM report_images WHERE id = ? AND report_id = ?', [$imageId, $report['id']]);
        if ($image === null) {
            throw new HttpException(404, 'IMAGE_NOT_FOUND', 'تصویر پیدا نشد.');
        }

        $isPublic = $report['status'] === 'approved'
            && $report['closed_at'] === null
            && strtotime((string) $report['starts_at']) <= time()
            && strtotime((string) $report['ends_at']) >= time();
        $isOwner = $request->user !== null && (int) $request->user['id'] === (int) $report['user_id'];

        if (!$isPublic && !$isOwner) {
            throw new HttpException(404, 'IMAGE_NOT_FOUND', 'تصویر پیدا نشد.');
        }

        $path = UploadService::absolutePath((string) $image['path']);
        if ($path === null) {
            throw new HttpException(404, 'IMAGE_NOT_FOUND', 'تصویر پیدا نشد.');
        }

        UploadService::serve($path);

        return Response::noContent();
    }

    public static function store(Request $request): Response
    {
        $data = Validator::validate($request->body(), self::rules(), self::labels());
        $keyHash = self::idempotencyHash($request, (int) $request->user['id']);
        $endpoint = 'POST /reports';

        if ($keyHash !== null) {
            $cached = IdempotencyService::find($keyHash, $endpoint);
            if ($cached !== null) {
                return $cached;
            }
        }

        $report = ReportService::create($data, $request->user, $request);
        $response = Response::ok($report, null, 201);

        if ($keyHash !== null) {
            IdempotencyService::store($keyHash, 'user:' . $request->user['id'], $endpoint, $response);
        }

        return $response;
    }

    public static function update(Request $request): Response
    {
        $data = Validator::validate($request->body(), self::rules(true), self::labels());
        $report = ReportService::update((string) ($request->params['public_id'] ?? ''), $data, $request->user);

        return Response::ok($report);
    }

    public static function mine(Request $request): Response
    {
        $result = ReportService::ownerList((int) $request->user['id'], $request);

        return Response::ok($result['items'], $result['meta']);
    }

    public static function mineShow(Request $request): Response
    {
        return Response::ok(ReportService::detailForOwner(
            (int) $request->user['id'],
            (string) ($request->params['public_id'] ?? '')
        ));
    }

    public static function closure(Request $request): Response
    {
        $reason = $request->string('reason');
        if ($reason !== null && mb_strlen($reason) > 500) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'دلیل گزارش بیش از حد طولانی است.', [
                'reason' => 'حداکثر ۵۰۰ کاراکتر.',
            ]);
        }

        return Response::ok(
            ReportService::requestClosure((string) ($request->params['public_id'] ?? ''), $request->user, $reason),
            null,
            201
        );
    }

    public static function uploadImage(Request $request): Response
    {
        $publicId = (string) ($request->params['public_id'] ?? '');
        $report = ReportService::findByPublicId($publicId);
        if ($report === null || (int) $report['user_id'] !== (int) $request->user['id']) {
            throw new HttpException(404, 'REPORT_NOT_FOUND', 'گزارش پیدا نشد.');
        }

        if (!in_array($report['status'], ['pending', 'needs_revision'], true)) {
            throw new HttpException(409, 'REPORT_LOCKED', 'در این وضعیت امکان افزودن تصویر وجود ندارد.');
        }

        $count = (int) Db::value('SELECT COUNT(*) FROM report_images WHERE report_id = ?', [$report['id']]);
        if ($count >= 3) {
            throw new HttpException(422, 'IMAGE_LIMIT', 'حداکثر ۳ تصویر برای هر گزارش مجاز است.');
        }

        $file = $request->file('image');
        if ($file === null) {
            throw new HttpException(422, 'UPLOAD_REQUIRED', 'تصویر را انتخاب کنید.');
        }

        $stored = UploadService::storeReportImage($file, (int) $report['id']);

        $imageId = Db::insert(
            'INSERT INTO report_images (report_id, path, thumb_path, mime, size_bytes, width, height, sort_order, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())',
            [
                $report['id'],
                $stored['path'],
                $stored['thumb_path'],
                $stored['mime'],
                $stored['size_bytes'],
                $stored['width'],
                $stored['height'],
                $count,
            ]
        );

        return Response::ok([
            'id'     => $imageId,
            'url'    => '/api/v1/reports/' . $report['public_id'] . '/images/' . $imageId,
            'width'  => $stored['width'],
            'height' => $stored['height'],
        ], null, 201);
    }

    public static function deleteImage(Request $request): Response
    {
        $report = ReportService::findByPublicId((string) ($request->params['public_id'] ?? ''));
        if ($report === null || (int) $report['user_id'] !== (int) $request->user['id']) {
            throw new HttpException(404, 'REPORT_NOT_FOUND', 'گزارش پیدا نشد.');
        }

        if (!in_array($report['status'], ['pending', 'needs_revision'], true)) {
            throw new HttpException(409, 'REPORT_LOCKED', 'حذف تصویر در این وضعیت مجاز نیست.');
        }

        $image = Db::one(
            'SELECT * FROM report_images WHERE id = ? AND report_id = ?',
            [(int) ($request->params['image_id'] ?? 0), $report['id']]
        );
        if ($image === null) {
            throw new HttpException(404, 'IMAGE_NOT_FOUND', 'تصویر پیدا نشد.');
        }

        Db::run('DELETE FROM report_images WHERE id = ?', [$image['id']]);
        UploadService::delete((string) $image['path']);
        UploadService::delete($image['thumb_path'] !== null ? (string) $image['thumb_path'] : null);

        return Response::ok(['deleted' => true]);
    }

    private static function idempotencyHash(Request $request, int $userId): ?string
    {
        if ($request->header('idempotency-key') !== null && $request->idempotencyKey() === null) {
            throw new HttpException(422, 'INVALID_IDEMPOTENCY_KEY', 'شناسه تکرار درخواست معتبر نیست.');
        }

        return IdempotencyService::keyHash($request, 'user:' . $userId);
    }
}

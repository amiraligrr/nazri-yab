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
use NazriYab\Services\ReportService;
use NazriYab\Services\UploadService;
use NazriYab\Support\Presenter;

final class AdminReportController
{
    public static function index(Request $request): Response
    {
        [$where, $params] = self::filters($request);
        $pagination = Paginator::params($request, 20, 100);
        $whereSql = implode(' AND ', $where);

        $total = (int) Db::value("SELECT COUNT(*) FROM reports r WHERE {$whereSql}", $params);
        $rows = Db::all(
            "SELECT r.id, r.public_id, r.title, r.menu, r.report_type, r.status, r.moderation_status,
                    r.created_at, r.starts_at, r.ends_at, r.address,
                    c.name AS city_name, p.name AS province_name,
                    u.first_name, u.last_name, u.phone,
                    (SELECT COUNT(*) FROM report_images i WHERE i.report_id = r.id) AS images_count
             FROM reports r
             JOIN cities c ON c.id = r.city_id
             JOIN provinces p ON p.id = r.province_id
             JOIN users u ON u.id = r.user_id
             WHERE {$whereSql}
             ORDER BY (r.status = 'pending') DESC, r.created_at DESC
             LIMIT {$pagination['per_page']} OFFSET {$pagination['offset']}",
            $params
        );

        return Response::ok(array_map([self::class, 'present'], $rows), [
            'pagination' => Paginator::meta($total, $pagination['page'], $pagination['per_page']),
        ]);
    }

    public static function show(Request $request): Response
    {
        $report = self::find((int) ($request->params['id'] ?? 0));
        $images = ReportService::images((int) $report['id']);
        $detail = Presenter::reportDetail($report, $images);
        $detail['status'] = $report['status'];
        $detail['moderation_status'] = $report['moderation_status'];
        $detail['moderation_summary'] = $report['moderation_summary'];
        $detail['rejection_reason'] = $report['rejection_reason'];
        $detail['is_active'] = $report['status'] === 'approved' && $report['closed_at'] === null;
        $detail['user'] = [
            'id'         => (int) $report['user_id'],
            'first_name' => $report['first_name'],
            'last_name'  => $report['last_name'],
            'phone'      => $report['phone'],
            'city'       => $report['user_city'],
            'created_at' => $report['user_created_at'],
        ];
        $detail['history'] = ReportService::historyForReport((int) $report['id']);
        $detail['closure_requests'] = Db::all(
            'SELECT c.public_id, c.reason, c.status, c.created_at, c.reviewed_at, c.review_note,
                    u.first_name, u.last_name
             FROM report_closure_requests c
             JOIN users u ON u.id = c.user_id
             WHERE c.report_id = ? ORDER BY c.id DESC',
            [$report['id']]
        );

        AuditService::record((int) $request->admin['id'], 'report.view', 'report', (string) $report['id'], null, null, $request);

        return Response::ok($detail);
    }

    public static function approve(Request $request): Response
    {
        $report = self::find((int) ($request->params['id'] ?? 0));
        if (!in_array($report['status'], ['pending', 'needs_revision'], true)) {
            throw new HttpException(409, 'INVALID_TRANSITION', 'این گزارش در وضعیت فعلی قابل تأیید نیست.');
        }

        $note = $request->string('note');
        Db::transaction(static function () use ($report, $request, $note): void {
            Db::run(
                'UPDATE reports SET status = "approved", approved_at = NOW(), reviewed_at = NOW(),
                    reviewer_id = ?, rejection_reason = NULL, updated_at = NOW() WHERE id = ?',
                [$request->admin['id'], $report['id']]
            );
            ReportService::history((int) $report['id'], (string) $report['status'], 'approved', 'admin', (int) $request->admin['id'], $note);
        });

        AuditService::record(
            (int) $request->admin['id'], 'report.approved', 'report', (string) $report['id'],
            ['status' => $report['status']], ['status' => 'approved', 'note' => $note], $request
        );

        return Response::ok(self::freshDetail((int) $report['id']));
    }

    public static function reject(Request $request): Response
    {
        $data = Validator::validate($request->body(), [
            'reason' => 'required|string|min:3|max:500',
        ], ['reason' => 'دلیل رد']);

        $report = self::find((int) ($request->params['id'] ?? 0));
        if (!in_array($report['status'], ['pending', 'needs_revision'], true)) {
            throw new HttpException(409, 'INVALID_TRANSITION', 'این گزارش در وضعیت فعلی قابل رد نیست.');
        }

        Db::transaction(static function () use ($report, $request, $data): void {
            Db::run(
                'UPDATE reports SET status = "rejected", reviewed_at = NOW(), reviewer_id = ?, rejection_reason = ?, updated_at = NOW() WHERE id = ?',
                [$request->admin['id'], $data['reason'], $report['id']]
            );
            ReportService::history((int) $report['id'], (string) $report['status'], 'rejected', 'admin', (int) $request->admin['id'], $data['reason']);
        });

        AuditService::record(
            (int) $request->admin['id'], 'report.rejected', 'report', (string) $report['id'],
            ['status' => $report['status']], ['status' => 'rejected', 'reason' => $data['reason']], $request
        );

        return Response::ok(self::freshDetail((int) $report['id']));
    }

    public static function revision(Request $request): Response
    {
        $data = Validator::validate($request->body(), [
            'reason' => 'required|string|min:3|max:500',
        ], ['reason' => 'توضیح اصلاح']);

        $report = self::find((int) ($request->params['id'] ?? 0));
        if (!in_array($report['status'], ['pending', 'needs_revision'], true)) {
            throw new HttpException(409, 'INVALID_TRANSITION', 'این گزارش در وضعیت فعلی قابل ارجاع برای اصلاح نیست.');
        }

        Db::transaction(static function () use ($report, $request, $data): void {
            Db::run(
                'UPDATE reports SET status = "needs_revision", reviewed_at = NOW(), reviewer_id = ?, rejection_reason = ?, updated_at = NOW() WHERE id = ?',
                [$request->admin['id'], $data['reason'], $report['id']]
            );
            ReportService::history((int) $report['id'], (string) $report['status'], 'needs_revision', 'admin', (int) $request->admin['id'], $data['reason']);
        });

        AuditService::record(
            (int) $request->admin['id'], 'report.needs_revision', 'report', (string) $report['id'],
            ['status' => $report['status']], ['status' => 'needs_revision', 'reason' => $data['reason']], $request
        );

        return Response::ok(self::freshDetail((int) $report['id']));
    }

    public static function close(Request $request): Response
    {
        $data = Validator::validate($request->body(), [
            'reason' => 'required|string|min:3|max:500',
        ], ['reason' => 'دلیل پایان فعالیت']);

        $report = self::find((int) ($request->params['id'] ?? 0));
        if ($report['status'] !== 'approved') {
            throw new HttpException(409, 'INVALID_TRANSITION', 'فقط گزارش تأییدشده قابل پایان دادن است.');
        }

        Db::transaction(static function () use ($report, $request, $data): void {
            Db::run(
                'UPDATE reports SET status = "expired", closed_at = NOW(), reviewer_id = ?, updated_at = NOW() WHERE id = ?',
                [$request->admin['id'], $report['id']]
            );
            ReportService::history((int) $report['id'], 'approved', 'expired', 'admin', (int) $request->admin['id'], $data['reason']);
        });

        AuditService::record(
            (int) $request->admin['id'], 'report.closed', 'report', (string) $report['id'],
            ['status' => 'approved'], ['status' => 'expired', 'reason' => $data['reason']], $request
        );

        return Response::ok(self::freshDetail((int) $report['id']));
    }

    public static function update(Request $request): Response
    {
        $data = Validator::validate($request->body(), [
            'title'         => 'sometimes|string|min:3|max:120',
            'menu'          => 'sometimes|string|min:2|max:160',
            'description'   => 'nullable|string|max:1000',
            'address'       => 'sometimes|string|min:5|max:255',
            'food_category' => 'sometimes|string|in:hot_meal,breakfast,dessert,drink,other',
        ], [
            'title' => 'عنوان', 'menu' => 'نوع غذا', 'description' => 'توضیحات', 'address' => 'آدرس',
        ]);

        if ($data === []) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'تغییری ارسال نشده است.');
        }

        $report = self::find((int) ($request->params['id'] ?? 0));

        $moderation = ModerationService::checkFields('admin_report', [
            'title' => $data['title'] ?? null,
            'menu' => $data['menu'] ?? null,
            'description' => $data['description'] ?? null,
            'address' => $data['address'] ?? null,
        ], null, (int) $request->admin['id']);
        if ($moderation['action'] === 'blocked') {
            throw new HttpException(422, 'CONTENT_NOT_ALLOWED', ModerationService::CONTENT_ERROR_MESSAGE);
        }

        $before = [];
        $fields = [];
        $params = [];
        foreach ($data as $field => $value) {
            if (in_array($field, ['title', 'menu', 'description', 'address', 'food_category'], true)) {
                $before[$field] = $report[$field] ?? null;
                $fields[] = "{$field} = ?";
                $params[] = $value;
            }
        }

        $fields[] = 'updated_at = NOW()';
        $params[] = $report['id'];
        Db::run('UPDATE reports SET ' . implode(', ', $fields) . ' WHERE id = ?', $params);

        AuditService::record(
            (int) $request->admin['id'], 'report.updated', 'report', (string) $report['id'],
            $before, $data, $request
        );

        return Response::ok(self::freshDetail((int) $report['id']));
    }

    public static function closureRequests(Request $request): Response
    {
        $pagination = Paginator::params($request, 20, 100);
        $where = ['1 = 1'];
        $params = [];
        $status = (string) $request->input('status', 'pending');
        if (in_array($status, ['pending', 'approved', 'rejected'], true)) {
            $where[] = 'c.status = ?';
            $params[] = $status;
        }
        $whereSql = implode(' AND ', $where);

        $total = (int) Db::value("SELECT COUNT(*) FROM report_closure_requests c WHERE {$whereSql}", $params);
        $rows = Db::all(
            "SELECT c.id, c.public_id, c.reason, c.status, c.created_at, c.reviewed_at,
                    r.public_id AS report_public_id, r.title AS report_title, r.status AS report_status,
                    u.first_name, u.last_name, u.phone
             FROM report_closure_requests c
             JOIN reports r ON r.id = c.report_id
             JOIN users u ON u.id = c.user_id
             WHERE {$whereSql}
             ORDER BY (c.status = 'pending') DESC, c.created_at DESC
             LIMIT {$pagination['per_page']} OFFSET {$pagination['offset']}",
            $params
        );

        return Response::ok($rows, ['pagination' => Paginator::meta($total, $pagination['page'], $pagination['per_page'])]);
    }

    public static function closureApprove(Request $request): Response
    {
        $closure = self::findClosure((int) ($request->params['id'] ?? 0));
        if ($closure['status'] !== 'pending') {
            throw new HttpException(409, 'INVALID_TRANSITION', 'این درخواست قبلاً بررسی شده است.');
        }

        $note = $request->string('note');
        Db::transaction(static function () use ($closure, $request, $note): void {
            Db::run(
                'UPDATE report_closure_requests SET status = "approved", reviewed_by = ?, reviewed_at = NOW(), review_note = ? WHERE id = ?',
                [$request->admin['id'], $note, $closure['id']]
            );
            Db::run(
                'UPDATE reports SET status = "expired", closed_at = NOW(), updated_at = NOW() WHERE id = ? AND status = "approved"',
                [$closure['report_id']]
            );
            ReportService::history((int) $closure['report_id'], 'approved', 'expired', 'admin', (int) $request->admin['id'], $note ?? 'تأیید گزارش پایان فعالیت');
        });

        AuditService::record(
            (int) $request->admin['id'], 'closure.approved', 'report_closure_request', (string) $closure['id'],
            ['status' => 'pending'], ['status' => 'approved', 'report_id' => $closure['report_id']], $request
        );

        return Response::ok(['id' => (int) $closure['id'], 'status' => 'approved']);
    }

    public static function closureReject(Request $request): Response
    {
        $data = Validator::validate($request->body(), [
            'note' => 'required|string|min:3|max:500',
        ], ['note' => 'دلیل رد']);

        $closure = self::findClosure((int) ($request->params['id'] ?? 0));
        if ($closure['status'] !== 'pending') {
            throw new HttpException(409, 'INVALID_TRANSITION', 'این درخواست قبلاً بررسی شده است.');
        }

        Db::run(
            'UPDATE report_closure_requests SET status = "rejected", reviewed_by = ?, reviewed_at = NOW(), review_note = ? WHERE id = ?',
            [$request->admin['id'], $data['note'], $closure['id']]
        );

        AuditService::record(
            (int) $request->admin['id'], 'closure.rejected', 'report_closure_request', (string) $closure['id'],
            ['status' => 'pending'], ['status' => 'rejected', 'note' => $data['note']], $request
        );

        return Response::ok(['id' => (int) $closure['id'], 'status' => 'rejected']);
    }

    public static function map(Request $request): Response
    {
        $where = ['r.deleted_at IS NULL'];
        $params = [];

        $status = (string) $request->input('status', '');
        if (in_array($status, ['pending', 'approved', 'rejected', 'needs_revision', 'expired'], true)) {
            $where[] = 'r.status = ?';
            $params[] = $status;
        }

        $minLat = filter_var($request->input('min_lat'), FILTER_VALIDATE_FLOAT);
        $maxLat = filter_var($request->input('max_lat'), FILTER_VALIDATE_FLOAT);
        $minLng = filter_var($request->input('min_lng'), FILTER_VALIDATE_FLOAT);
        $maxLng = filter_var($request->input('max_lng'), FILTER_VALIDATE_FLOAT);

        if ($minLat !== false && $maxLat !== false && $minLng !== false && $maxLng !== false) {
            $where[] = 'r.latitude BETWEEN ? AND ? AND r.longitude BETWEEN ? AND ?';
            array_push($params, $minLat, $maxLat, $minLng, $maxLng);
        }

        $rows = Db::all(
            'SELECT r.public_id, r.title, r.status, r.moderation_status, r.latitude, r.longitude, r.starts_at, r.ends_at,
                    c.name AS city_name
             FROM reports r JOIN cities c ON c.id = r.city_id
             WHERE ' . implode(' AND ', $where) . ' ORDER BY r.created_at DESC LIMIT 1000',
            $params
        );

        return Response::ok($rows);
    }

    public static function export(Request $request): Response
    {
        [$where, $params] = self::filters($request);
        $rows = Db::all(
            'SELECT r.public_id, r.title, r.menu, r.report_type, r.status, r.moderation_status,
                    r.address, r.latitude, r.longitude, r.starts_at, r.ends_at, r.created_at,
                    c.name AS city, p.name AS province, u.first_name, u.last_name, u.phone
             FROM reports r
             JOIN cities c ON c.id = r.city_id
             JOIN provinces p ON p.id = r.province_id
             JOIN users u ON u.id = r.user_id
             WHERE ' . implode(' AND ', $where) . ' ORDER BY r.created_at DESC LIMIT 5000',
            $params
        );

        AuditService::record((int) $request->admin['id'], 'report.exported', 'report', null, null, ['count' => count($rows)], $request);

        return Response::csv('nazriyab-reports-' . date('Ymd') . '.csv', [
            'شناسه', 'عنوان', 'غذا', 'نوع', 'وضعیت', 'بررسی محتوا', 'استان', 'شهر', 'آدرس',
            'عرض', 'طول', 'شروع', 'پایان', 'ثبت', 'نام گزارش‌دهنده', 'موبایل',
        ], array_map(static fn (array $row): array => [
            $row['public_id'], $row['title'], $row['menu'], $row['report_type'], $row['status'],
            $row['moderation_status'], $row['province'], $row['city'], $row['address'],
            $row['latitude'], $row['longitude'], $row['starts_at'], $row['ends_at'], $row['created_at'],
            $row['first_name'] . ' ' . $row['last_name'], $row['phone'],
        ], $rows));
    }

    public static function image(Request $request): Response
    {
        $image = Db::one('SELECT path FROM report_images WHERE id = ?', [(int) ($request->params['image_id'] ?? 0)]);
        if ($image === null) {
            throw new HttpException(404, 'IMAGE_NOT_FOUND', 'تصویر پیدا نشد.');
        }

        $absolute = UploadService::absolutePath((string) $image['path']);
        if ($absolute === null) {
            throw new HttpException(404, 'IMAGE_NOT_FOUND', 'تصویر پیدا نشد.');
        }

        UploadService::serve($absolute);

        return Response::noContent();
    }

    /** @return array{0:array<int,string>,1:array<int,mixed>} */
    private static function filters(Request $request): array
    {
        $where = ['r.deleted_at IS NULL'];
        $params = [];

        $status = (string) $request->input('status', '');
        if (in_array($status, ['pending', 'approved', 'rejected', 'needs_revision', 'expired'], true)) {
            $where[] = 'r.status = ?';
            $params[] = $status;
        }

        if ($request->bool('flagged')) {
            $where[] = "r.moderation_status = 'flagged'";
        }

        $q = trim((string) $request->input('q', ''));
        if ($q !== '') {
            $where[] = '(r.title LIKE ? OR r.address LIKE ? OR r.public_id = ?)';
            $like = '%' . str_replace(['%', '_'], '', $q) . '%';
            array_push($params, $like, $like, strtoupper($q));
        }

        $cityId = (int) $request->input('city_id', 0);
        if ($cityId > 0) {
            $where[] = 'r.city_id = ?';
            $params[] = $cityId;
        }

        $provinceId = (int) $request->input('province_id', 0);
        if ($provinceId > 0) {
            $where[] = 'r.province_id = ?';
            $params[] = $provinceId;
        }

        $type = (string) $request->input('report_type', '');
        if (in_array($type, ['nazri', 'mokeb', 'salavati', 'other'], true)) {
            $where[] = 'r.report_type = ?';
            $params[] = $type;
        }

        $from = $request->string('from');
        if ($from !== null && preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) === 1) {
            $where[] = 'r.created_at >= ?';
            $params[] = $from . ' 00:00:00';
        }

        $to = $request->string('to');
        if ($to !== null && preg_match('/^\d{4}-\d{2}-\d{2}$/', $to) === 1) {
            $where[] = 'r.created_at <= ?';
            $params[] = $to . ' 23:59:59';
        }

        return [$where, $params];
    }

    /** @return array<string, mixed> */
    private static function find(int $id): array
    {
        $report = Db::one(
            'SELECT r.*, c.name AS city_name, p.name AS province_name,
                    u.first_name, u.last_name, u.phone, u.created_at AS user_created_at,
                    uc.name AS user_city
             FROM reports r
             JOIN cities c ON c.id = r.city_id
             JOIN provinces p ON p.id = r.province_id
             JOIN users u ON u.id = r.user_id
             JOIN cities uc ON uc.id = u.city_id
             WHERE r.id = ? AND r.deleted_at IS NULL',
            [$id]
        );

        if ($report === null) {
            throw new HttpException(404, 'REPORT_NOT_FOUND', 'گزارش پیدا نشد.');
        }

        return $report;
    }

    /** @return array<string, mixed> */
    private static function findClosure(int $id): array
    {
        $closure = Db::one('SELECT * FROM report_closure_requests WHERE id = ?', [$id]);
        if ($closure === null) {
            throw new HttpException(404, 'CLOSURE_NOT_FOUND', 'درخواست پایان فعالیت پیدا نشد.');
        }

        return $closure;
    }

    /** @return array<string, mixed> */
    private static function freshDetail(int $id): array
    {
        $report = self::find($id);

        return [
            'id'      => (int) $report['id'],
            'public_id' => $report['public_id'],
            'status'  => $report['status'],
            'moderation_status' => $report['moderation_status'],
            'rejection_reason' => $report['rejection_reason'],
            'approved_at' => $report['approved_at'],
            'closed_at' => $report['closed_at'],
        ];
    }

    /** @param array<string, mixed> $row */
    public static function present(array $row): array
    {
        return [
            'id'                => (int) $row['id'],
            'public_id'         => $row['public_id'],
            'title'             => $row['title'],
            'menu'              => $row['menu'],
            'report_type'       => $row['report_type'],
            'status'            => $row['status'],
            'moderation_status' => $row['moderation_status'],
            'province'          => $row['province_name'],
            'city'              => $row['city_name'],
            'address'           => $row['address'],
            'starts_at'         => $row['starts_at'],
            'ends_at'           => $row['ends_at'],
            'created_at'         => $row['created_at'],
            'user'              => [
                'name'  => trim($row['first_name'] . ' ' . $row['last_name']),
                'phone' => $row['phone'],
            ],
            'images_count'      => (int) $row['images_count'],
        ];
    }
}

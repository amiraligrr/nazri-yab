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

final class AdminUserController
{
    public static function index(Request $request): Response
    {
        [$where, $params] = self::filters($request);
        $whereSql = implode(' AND ', $where);
        $pagination = Paginator::params($request, 20, 100);

        $total = (int) Db::value("SELECT COUNT(*) FROM users u WHERE {$whereSql}", $params);
        $rows = Db::all(
            "SELECT u.id, u.first_name, u.last_name, u.phone, u.age, u.status,
                    u.phone_verified, u.created_at, u.last_active_at,
                    c.name AS city_name, p.name AS province_name,
                    (SELECT COUNT(*) FROM reports r WHERE r.user_id = u.id AND r.deleted_at IS NULL) AS reports_count,
                    (SELECT COUNT(*) FROM reports r WHERE r.user_id = u.id AND r.status = 'approved' AND r.deleted_at IS NULL) AS approved_count,
                    (SELECT COALESCE(SUM(d.amount_toman), 0) FROM donations d WHERE d.user_id = u.id AND d.status = 'verified') AS donations_total
             FROM users u
             JOIN cities c ON c.id = u.city_id
             JOIN provinces p ON p.id = u.province_id
             WHERE {$whereSql}
             ORDER BY u.created_at DESC
             LIMIT {$pagination['per_page']} OFFSET {$pagination['offset']}",
            $params
        );

        return Response::ok(array_map([self::class, 'present'], $rows), [
            'pagination' => Paginator::meta($total, $pagination['page'], $pagination['per_page']),
        ]);
    }

    public static function show(Request $request): Response
    {
        $userId = (int) ($request->params['id'] ?? 0);
        $user = Db::one(
            'SELECT u.*, c.name AS city_name, p.name AS province_name
             FROM users u JOIN cities c ON c.id = u.city_id JOIN provinces p ON p.id = u.province_id
             WHERE u.id = ?',
            [$userId]
        );

        if ($user === null) {
            throw new HttpException(404, 'USER_NOT_FOUND', 'کاربر پیدا نشد.');
        }

        AuditService::record((int) $request->admin['id'], 'user.view', 'user', (string) $userId, null, null, $request);

        $sessions = Db::all(
            'SELECT id, device_label, platform, app_version, created_at, last_used_at, expires_at
             FROM user_sessions WHERE user_id = ? AND revoked_at IS NULL AND expires_at > NOW()
             ORDER BY last_used_at DESC',
            [$userId]
        );
        $reports = Db::all(
            'SELECT public_id, title, status, created_at FROM reports WHERE user_id = ? AND deleted_at IS NULL
             ORDER BY created_at DESC LIMIT 10',
            [$userId]
        );
        $donations = Db::all(
            "SELECT public_id, product_id, amount_toman, status, created_at FROM donations WHERE user_id = ?
             ORDER BY created_at DESC LIMIT 10",
            [$userId]
        );

        return Response::ok([
            'user' => self::present($user) + [
                'terms_version' => $user['terms_version'],
                'privacy_version' => $user['privacy_version'],
                'donations_total' => (int) Db::value(
                    "SELECT COALESCE(SUM(amount_toman), 0) FROM donations WHERE user_id = ? AND status = 'verified'",
                    [$userId]
                ),
            ],
            'sessions' => $sessions,
            'reports'  => $reports,
            'donations'=> $donations,
        ]);
    }

    public static function updateStatus(Request $request): Response
    {
        $data = Validator::validate($request->body(), [
            'status' => 'required|string|in:active,blocked',
            'reason' => 'nullable|string|max:300',
        ]);

        $userId = (int) ($request->params['id'] ?? 0);
        $user = Db::one('SELECT id, status, first_name, last_name FROM users WHERE id = ?', [$userId]);
        if ($user === null) {
            throw new HttpException(404, 'USER_NOT_FOUND', 'کاربر پیدا نشد.');
        }

        Db::run('UPDATE users SET status = ?, updated_at = NOW() WHERE id = ?', [$data['status'], $userId]);
        if ($data['status'] === 'blocked') {
            Db::run('UPDATE user_sessions SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL', [$userId]);
        }

        AuditService::record(
            (int) $request->admin['id'],
            'user.status_changed',
            'user',
            (string) $userId,
            ['status' => $user['status']],
            ['status' => $data['status'], 'reason' => $data['reason'] ?? null],
            $request
        );

        return Response::ok(['id' => $userId, 'status' => $data['status']]);
    }

    public static function revokeSessions(Request $request): Response
    {
        $userId = (int) ($request->params['id'] ?? 0);
        $count = Db::run('UPDATE user_sessions SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL', [$userId])->rowCount();

        AuditService::record((int) $request->admin['id'], 'user.sessions_revoked', 'user', (string) $userId, null, ['count' => $count], $request);

        return Response::ok(['revoked' => $count]);
    }

    public static function destroy(Request $request): Response
    {
        $userId = (int) ($request->params['id'] ?? 0);
        $user = Db::one('SELECT id, deleted_at FROM users WHERE id = ?', [$userId]);
        if ($user === null) {
            throw new HttpException(404, 'USER_NOT_FOUND', 'کاربر پیدا نشد.');
        }

        Db::transaction(static function () use ($userId): void {
            Db::run('UPDATE users SET deleted_at = NOW(), status = "blocked" WHERE id = ?', [$userId]);
            Db::run('UPDATE user_sessions SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL', [$userId]);
        });

        AuditService::record((int) $request->admin['id'], 'user.deleted', 'user', (string) $userId, null, null, $request);

        return Response::ok(['deleted' => true]);
    }

    public static function export(Request $request): Response
    {
        [$where, $params] = self::filters($request);
        $rows = Db::all(
            'SELECT u.id, u.first_name, u.last_name, u.phone, u.age, p.name AS province, c.name AS city,
                    u.status, u.phone_verified, u.created_at, u.last_active_at
             FROM users u JOIN cities c ON c.id = u.city_id JOIN provinces p ON p.id = u.province_id
             WHERE ' . implode(' AND ', $where) . ' ORDER BY u.created_at DESC LIMIT 5000',
            $params
        );

        AuditService::record((int) $request->admin['id'], 'user.exported', 'user', null, null, ['count' => count($rows)], $request);

        return Response::csv('nazriyab-users-' . date('Ymd') . '.csv', [
            'ID', 'نام', 'نام خانوادگی', 'موبایل', 'سن', 'استان', 'شهر', 'وضعیت', 'تأیید موبایل', 'تاریخ عضویت', 'آخرین فعالیت',
        ], array_map(static fn (array $row): array => [
            $row['id'], $row['first_name'], $row['last_name'], $row['phone'], $row['age'],
            $row['province'], $row['city'], $row['status'], $row['phone_verified'] ? 'بله' : 'خیر',
            $row['created_at'], $row['last_active_at'],
        ], $rows));
    }

    /** @return array{0:array<int,string>,1:array<int,mixed>} */
    private static function filters(Request $request): array
    {
        $where = ['u.deleted_at IS NULL'];
        $params = [];

        $q = trim((string) $request->input('q', ''));
        if ($q !== '') {
            $where[] = '(u.first_name LIKE ? OR u.last_name LIKE ? OR u.phone LIKE ?)';
            $like = '%' . str_replace(['%', '_'], '', $q) . '%';
            array_push($params, $like, $like, $like);
        }

        $status = (string) $request->input('status', '');
        if (in_array($status, ['active', 'blocked'], true)) {
            $where[] = 'u.status = ?';
            $params[] = $status;
        }

        $cityId = (int) $request->input('city_id', 0);
        if ($cityId > 0) {
            $where[] = 'u.city_id = ?';
            $params[] = $cityId;
        }

        return [$where, $params];
    }

    /** @param array<string, mixed> $row */
    public static function present(array $row): array
    {
        return [
            'id'            => (int) $row['id'],
            'first_name'    => $row['first_name'],
            'last_name'     => $row['last_name'],
            'phone'         => $row['phone'],
            'age'           => isset($row['age']) ? (int) $row['age'] : null,
            'status'        => $row['status'] ?? null,
            'phone_verified'=> isset($row['phone_verified']) ? (bool) $row['phone_verified'] : false,
            'province'      => $row['province_name'] ?? null,
            'city'          => $row['city_name'] ?? null,
            'reports_count' => isset($row['reports_count']) ? (int) $row['reports_count'] : null,
            'approved_count'=> isset($row['approved_count']) ? (int) $row['approved_count'] : null,
            'donations_total' => isset($row['donations_total']) ? (int) $row['donations_total'] : null,
            'created_at'    => $row['created_at'] ?? null,
            'last_active_at'=> $row['last_active_at'] ?? null,
        ];
    }
}

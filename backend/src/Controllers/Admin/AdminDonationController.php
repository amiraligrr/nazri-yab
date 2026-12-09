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

final class AdminDonationController
{
    public static function index(Request $request): Response
    {
        [$where, $params] = self::filters($request);
        $pagination = Paginator::params($request, 20, 100);
        $whereSql = implode(' AND ', $where);

        $total = (int) Db::value("SELECT COUNT(*) FROM donations d JOIN users u ON u.id = d.user_id WHERE {$whereSql}", $params);
        $rows = Db::all(
            "SELECT d.id, d.public_id, d.product_id, d.amount_toman, d.status, d.signature_verified,
                    d.verification_method, d.provider, d.provider_order_id, d.show_name, d.show_amount,
                    d.display_name, d.failure_reason, d.created_at, d.verified_at,
                    u.first_name, u.last_name, u.phone
             FROM donations d JOIN users u ON u.id = d.user_id
             WHERE {$whereSql}
             ORDER BY d.created_at DESC
             LIMIT {$pagination['per_page']} OFFSET {$pagination['offset']}",
            $params
        );

        $summary = Db::one(
            "SELECT
                COALESCE(SUM(CASE WHEN d.status = 'verified' THEN d.amount_toman END), 0) AS verified_total,
                SUM(d.status = 'verified') AS verified_count,
                SUM(d.status = 'failed') AS failed_count,
                SUM(d.provider = 'myket' AND d.status = 'verified') AS myket_count,
                SUM(d.provider = 'bazaar' AND d.status = 'verified') AS bazaar_count
             FROM donations d JOIN users u ON u.id = d.user_id WHERE {$whereSql}",
            $params
        );

        return Response::ok($rows, [
            'pagination' => Paginator::meta($total, $pagination['page'], $pagination['per_page']),
            'summary'    => [
                'verified_total_toman' => (int) ($summary['verified_total'] ?? 0),
                'verified_count'       => (int) ($summary['verified_count'] ?? 0),
                'failed_count'         => (int) ($summary['failed_count'] ?? 0),
                'myket_count'          => (int) ($summary['myket_count'] ?? 0),
                'bazaar_count'         => (int) ($summary['bazaar_count'] ?? 0),
            ],
        ]);
    }

    public static function show(Request $request): Response
    {
        $donation = Db::one(
            'SELECT d.*, u.first_name, u.last_name, u.phone, u.created_at AS user_created_at
             FROM donations d JOIN users u ON u.id = d.user_id WHERE d.id = ?',
            [(int) ($request->params['id'] ?? 0)]
        );

        if ($donation === null) {
            throw new HttpException(404, 'DONATION_NOT_FOUND', 'حمایت پیدا نشد.');
        }

        AuditService::record((int) $request->admin['id'], 'donation.view', 'donation', (string) $donation['id'], null, null, $request);

        unset($donation['purchase_token_hash']);

        return Response::ok([
            'donation' => $donation,
            'events'   => Db::all(
                'SELECT event, detail_json, created_at FROM donation_events WHERE donation_id = ? ORDER BY id',
                [$donation['id']]
            ),
            'user' => [
                'id' => (int) $donation['user_id'],
                'name' => $donation['first_name'] . ' ' . $donation['last_name'],
                'phone' => $donation['phone'],
            ],
        ]);
    }

    public static function export(Request $request): Response
    {
        [$where, $params] = self::filters($request);
        $rows = Db::all(
            'SELECT d.public_id, d.provider, d.product_id, d.amount_toman, d.status, d.signature_verified,
                    d.verification_method, d.provider_order_id, d.display_name, d.show_name, d.show_amount,
                    d.created_at, d.verified_at, u.first_name, u.last_name, u.phone
             FROM donations d JOIN users u ON u.id = d.user_id
             WHERE ' . implode(' AND ', $where) . ' ORDER BY d.created_at DESC LIMIT 5000',
            $params
        );

        AuditService::record((int) $request->admin['id'], 'donation.exported', 'donation', null, null, ['count' => count($rows)], $request);

        return Response::csv('nazriyab-donations-' . date('Ymd') . '.csv', [
            'شناسه', 'فروشگاه', 'شناسه محصول', 'مبلغ (تومان)', 'وضعیت', 'تأیید امضا', 'روش تأیید', 'شناسه سفارش',
            'نام نمایشی', 'نمایش نام', 'نمایش مبلغ', 'تاریخ ثبت', 'تاریخ تأیید', 'کاربر', 'موبایل',
        ], array_map(static fn (array $row): array => [
            $row['public_id'], $row['provider'], $row['product_id'], $row['amount_toman'], $row['status'],
            $row['signature_verified'] ? 'بله' : 'خیر', $row['verification_method'] ?? '—', $row['provider_order_id'],
            $row['display_name'], $row['show_name'] ? 'بله' : 'خیر', $row['show_amount'] ? 'بله' : 'خیر',
            $row['created_at'], $row['verified_at'], $row['first_name'] . ' ' . $row['last_name'], $row['phone'],
        ], $rows));
    }

    public static function supporters(Request $request): Response
    {
        $pagination = Paginator::params($request, 20, 100);
        $total = (int) Db::value('SELECT COUNT(*) FROM supporters');
        $rows = Db::all(
            "SELECT s.id, s.display_name, s.show_public, s.show_amount, s.total_toman, s.donations_count,
                    s.created_at, u.first_name, u.last_name, u.phone
             FROM supporters s JOIN users u ON u.id = s.user_id
             ORDER BY s.total_toman DESC
             LIMIT {$pagination['per_page']} OFFSET {$pagination['offset']}"
        );

        return Response::ok($rows, ['pagination' => Paginator::meta($total, $pagination['page'], $pagination['per_page'])]);
    }

    public static function hideSupporter(Request $request): Response
    {
        $supporterId = (int) ($request->params['id'] ?? 0);
        $supporter = Db::one('SELECT id, show_public, display_name FROM supporters WHERE id = ?', [$supporterId]);
        if ($supporter === null) {
            throw new HttpException(404, 'SUPPORTER_NOT_FOUND', 'حامی پیدا نشد.');
        }

        // Admins may reduce exposure, never increase a user's consent.
        Db::run('UPDATE supporters SET show_public = 0, updated_at = NOW() WHERE id = ?', [$supporterId]);
        AuditService::record(
            (int) $request->admin['id'], 'supporter.hidden', 'supporter', (string) $supporterId,
            ['show_public' => (bool) $supporter['show_public']], ['show_public' => false], $request
        );

        return Response::ok(['id' => $supporterId, 'show_public' => false]);
    }

    /** @return array{0:array<int,string>,1:array<int,mixed>} */
    private static function filters(Request $request): array
    {
        $where = ['1 = 1'];
        $params = [];

        $status = (string) $request->input('status', '');
        if (in_array($status, ['pending', 'verified', 'failed', 'refunded'], true)) {
            $where[] = 'd.status = ?';
            $params[] = $status;
        }

        $store = (string) $request->input('store', '');
        if (in_array($store, ['myket', 'bazaar'], true)) {
            $where[] = 'd.provider = ?';
            $params[] = $store;
        }

        $q = trim((string) $request->input('q', ''));
        if ($q !== '') {
            $where[] = '(d.public_id = ? OR d.provider_order_id = ? OR u.phone LIKE ?)';
            $like = '%' . str_replace(['%', '_'], '', $q) . '%';
            array_push($params, strtoupper($q), $q, $like);
        }

        $from = $request->string('from');
        if ($from !== null && preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) === 1) {
            $where[] = 'd.created_at >= ?';
            $params[] = $from . ' 00:00:00';
        }

        $to = $request->string('to');
        if ($to !== null && preg_match('/^\d{4}-\d{2}-\d{2}$/', $to) === 1) {
            $where[] = 'd.created_at <= ?';
            $params[] = $to . ' 23:59:59';
        }

        return [$where, $params];
    }
}

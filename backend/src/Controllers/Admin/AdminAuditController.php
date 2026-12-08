<?php

declare(strict_types=1);

namespace NazriYab\Controllers\Admin;

use NazriYab\Core\Db;
use NazriYab\Core\Paginator;
use NazriYab\Core\Request;
use NazriYab\Core\Response;

final class AdminAuditController
{
    public static function index(Request $request): Response
    {
        [$where, $params] = self::filters($request);
        $pagination = Paginator::params($request, 30, 100);
        $whereSql = implode(' AND ', $where);

        $total = (int) Db::value("SELECT COUNT(*) FROM admin_audit_logs a WHERE {$whereSql}", $params);
        $rows = Db::all(
            "SELECT a.id, a.admin_id, u.username AS admin_username, a.action, a.entity_type, a.entity_id,
                    a.before_json, a.after_json, a.created_at
             FROM admin_audit_logs a LEFT JOIN admin_users u ON u.id = a.admin_id
             WHERE {$whereSql} ORDER BY a.id DESC
             LIMIT {$pagination['per_page']} OFFSET {$pagination['offset']}",
            $params
        );

        return Response::ok($rows, ['pagination' => Paginator::meta($total, $pagination['page'], $pagination['per_page'])]);
    }

    public static function export(Request $request): Response
    {
        [$where, $params] = self::filters($request);
        $rows = Db::all(
            'SELECT a.id, u.username AS admin_username, a.action, a.entity_type, a.entity_id, a.created_at
             FROM admin_audit_logs a LEFT JOIN admin_users u ON u.id = a.admin_id
             WHERE ' . implode(' AND ', $where) . ' ORDER BY a.id DESC LIMIT 10000',
            $params
        );

        return Response::csv('nazriyab-audit-' . date('Ymd') . '.csv', [
            'ID', 'مدیر', 'اقدام', 'نوع موجودیت', 'شناسه موجودیت', 'زمان',
        ], array_map(static fn (array $row): array => [
            $row['id'], $row['admin_username'], $row['action'], $row['entity_type'], $row['entity_id'], $row['created_at'],
        ], $rows));
    }

    /** @return array{0:array<int,string>,1:array<int,mixed>} */
    private static function filters(Request $request): array
    {
        $where = ['1 = 1'];
        $params = [];

        $action = trim((string) $request->input('action', ''));
        if ($action !== '') {
            $where[] = 'a.action LIKE ?';
            $params[] = str_replace(['%', '_'], '', $action) . '%';
        }

        $adminId = (int) $request->input('admin_id', 0);
        if ($adminId > 0) {
            $where[] = 'a.admin_id = ?';
            $params[] = $adminId;
        }

        $entityType = trim((string) $request->input('entity_type', ''));
        if ($entityType !== '') {
            $where[] = 'a.entity_type = ?';
            $params[] = $entityType;
        }

        $from = $request->string('from');
        if ($from !== null && preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) === 1) {
            $where[] = 'a.created_at >= ?';
            $params[] = $from . ' 00:00:00';
        }

        $to = $request->string('to');
        if ($to !== null && preg_match('/^\d{4}-\d{2}-\d{2}$/', $to) === 1) {
            $where[] = 'a.created_at <= ?';
            $params[] = $to . ' 23:59:59';
        }

        return [$where, $params];
    }
}

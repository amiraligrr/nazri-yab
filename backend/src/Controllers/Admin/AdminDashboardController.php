<?php

declare(strict_types=1);

namespace NazriYab\Controllers\Admin;

use NazriYab\Core\Db;
use NazriYab\Core\Paginator;
use NazriYab\Core\Request;
use NazriYab\Core\Response;
use NazriYab\Services\StatsService;

final class AdminDashboardController
{
    public static function dashboard(Request $request): Response
    {
        $range = (int) $request->input('range', 30);

        return Response::ok(StatsService::dashboard($range));
    }

    public static function analytics(Request $request): Response
    {
        $dashboard = StatsService::dashboard((int) $request->input('range', 30));

        $dashboard['moderation'] = [
            'rules_active' => (int) Db::value('SELECT COUNT(*) FROM moderation_rules WHERE is_active = 1'),
            'blocked_events_30d' => (int) Db::value(
                "SELECT COUNT(*) FROM moderation_logs WHERE action = 'blocked' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)"
            ),
            'flagged_events_30d' => (int) Db::value(
                "SELECT COUNT(*) FROM moderation_logs WHERE action = 'flagged' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)"
            ),
        ];
        $dashboard['support'] = [
            'open' => (int) Db::value("SELECT COUNT(*) FROM support_messages WHERE status = 'open'"),
            'answered' => (int) Db::value("SELECT COUNT(*) FROM support_messages WHERE status = 'answered'"),
        ];
        $dashboard['top_provinces'] = array_map(static fn (array $row): array => [
            'province' => $row['province'],
            'count'    => (int) $row['total'],
        ], Db::all(
            "SELECT p.name AS province, COUNT(*) AS total
             FROM reports r JOIN provinces p ON p.id = r.province_id
             WHERE r.deleted_at IS NULL
             GROUP BY p.id, p.name ORDER BY total DESC LIMIT 8"
        ));
        $dashboard['supporters'] = Db::one(
            'SELECT COUNT(*) AS count, COALESCE(SUM(total_toman), 0) AS total FROM supporters'
        );
        $dashboard['donations_by_store'] = Db::all(
            "SELECT provider AS store, COUNT(*) AS count, COALESCE(SUM(amount_toman), 0) AS amount
             FROM donations WHERE status = 'verified' GROUP BY provider"
        );

        return Response::ok($dashboard);
    }

    public static function health(Request $request): Response
    {
        return Response::ok(StatsService::health());
    }

    public static function systemLogs(Request $request): Response
    {
        $pagination = Paginator::params($request, 30, 100);
        $where = ['1 = 1'];
        $params = [];

        $level = (string) $request->input('level', '');
        if (in_array($level, ['debug', 'info', 'warning', 'error', 'critical'], true)) {
            $where[] = 'level = ?';
            $params[] = $level;
        }

        $channel = trim((string) $request->input('channel', ''));
        if ($channel !== '') {
            $where[] = 'channel = ?';
            $params[] = $channel;
        }

        $whereSql = implode(' AND ', $where);
        $total = (int) Db::value("SELECT COUNT(*) FROM system_logs WHERE {$whereSql}", $params);
        $rows = Db::all(
            "SELECT id, level, channel, message, context_json, request_id, created_at
             FROM system_logs WHERE {$whereSql}
             ORDER BY id DESC LIMIT {$pagination['per_page']} OFFSET {$pagination['offset']}",
            $params
        );

        return Response::ok($rows, ['pagination' => Paginator::meta($total, $pagination['page'], $pagination['per_page'])]);
    }
}

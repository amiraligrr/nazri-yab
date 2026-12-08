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

final class AdminSupportController
{
    public static function index(Request $request): Response
    {
        $pagination = Paginator::params($request, 20, 100);
        $where = ['1 = 1'];
        $params = [];

        $status = (string) $request->input('status', '');
        if (in_array($status, ['open', 'answered', 'closed'], true)) {
            $where[] = 's.status = ?';
            $params[] = $status;
        }

        $q = trim((string) $request->input('q', ''));
        if ($q !== '') {
            $where[] = '(s.subject LIKE ? OR s.message LIKE ? OR s.public_id = ?)';
            $like = '%' . str_replace(['%', '_'], '', $q) . '%';
            array_push($params, $like, $like, strtoupper($q));
        }

        $whereSql = implode(' AND ', $where);
        $total = (int) Db::value("SELECT COUNT(*) FROM support_messages s WHERE {$whereSql}", $params);
        $rows = Db::all(
            "SELECT s.id, s.public_id, s.name, s.subject, s.message, s.status, s.created_at,
                    u.first_name, u.last_name, u.phone
             FROM support_messages s LEFT JOIN users u ON u.id = s.user_id
             WHERE {$whereSql}
             ORDER BY (s.status = 'open') DESC, s.created_at DESC
             LIMIT {$pagination['per_page']} OFFSET {$pagination['offset']}",
            $params
        );

        return Response::ok($rows, ['pagination' => Paginator::meta($total, $pagination['page'], $pagination['per_page'])]);
    }

    public static function show(Request $request): Response
    {
        $message = self::find((int) ($request->params['id'] ?? 0));

        return Response::ok([
            'message' => $message,
            'user'    => $message['user_id'] !== null ? Db::one(
                'SELECT id, first_name, last_name, phone FROM users WHERE id = ?',
                [$message['user_id']]
            ) : null,
        ]);
    }

    public static function reply(Request $request): Response
    {
        $data = Validator::validate($request->body(), [
            'reply' => 'required|string|min:3|max:4000',
        ], ['reply' => 'پاسخ']);

        $message = self::find((int) ($request->params['id'] ?? 0));
        Db::run(
            'UPDATE support_messages SET reply = ?, status = "answered", replied_by = ?, replied_at = NOW(), updated_at = NOW() WHERE id = ?',
            [$data['reply'], $request->admin['id'], $message['id']]
        );

        AuditService::record(
            (int) $request->admin['id'], 'support.replied', 'support_message', (string) $message['id'],
            ['status' => $message['status']], ['status' => 'answered'], $request
        );

        return Response::ok(self::find((int) $message['id']));
    }

    public static function close(Request $request): Response
    {
        $message = self::find((int) ($request->params['id'] ?? 0));
        Db::run('UPDATE support_messages SET status = "closed", updated_at = NOW() WHERE id = ?', [$message['id']]);
        AuditService::record((int) $request->admin['id'], 'support.closed', 'support_message', (string) $message['id'], null, null, $request);

        return Response::ok(['id' => (int) $message['id'], 'status' => 'closed']);
    }

    /** @return array<string, mixed> */
    private static function find(int $id): array
    {
        $message = Db::one('SELECT * FROM support_messages WHERE id = ?', [$id]);
        if ($message === null) {
            throw new HttpException(404, 'SUPPORT_NOT_FOUND', 'پیام پیدا نشد.');
        }

        return $message;
    }
}

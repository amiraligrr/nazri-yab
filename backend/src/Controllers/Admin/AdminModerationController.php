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
use NazriYab\Support\PersianText;

final class AdminModerationController
{
    public static function rules(Request $request): Response
    {
        $pagination = Paginator::params($request, 50, 200);
        $where = ['1 = 1'];
        $params = [];

        $type = (string) $request->input('type', '');
        if (in_array($type, ['word', 'phrase', 'regex', 'allow'], true)) {
            $where[] = 'type = ?';
            $params[] = $type;
        }

        $q = trim((string) $request->input('q', ''));
        if ($q !== '') {
            $where[] = 'term LIKE ?';
            $params[] = '%' . str_replace(['%', '_'], '', $q) . '%';
        }

        $whereSql = implode(' AND ', $where);
        $total = (int) Db::value("SELECT COUNT(*) FROM moderation_rules WHERE {$whereSql}", $params);
        $rows = Db::all(
            "SELECT id, type, term, severity, category, note, is_active, created_at, updated_at
             FROM moderation_rules WHERE {$whereSql} ORDER BY id DESC
             LIMIT {$pagination['per_page']} OFFSET {$pagination['offset']}",
            $params
        );

        return Response::ok($rows, ['pagination' => Paginator::meta($total, $pagination['page'], $pagination['per_page'])]);
    }

    public static function store(Request $request): Response
    {
        $data = self::validateRule($request->body());
        $data = self::prepareTerm($data);

        $exists = Db::value('SELECT id FROM moderation_rules WHERE type = ? AND term = ?', [$data['type'], $data['term']]);
        if ($exists !== null) {
            throw new HttpException(409, 'RULE_EXISTS', 'این قاعده از قبل وجود دارد.');
        }

        $id = Db::insert(
            'INSERT INTO moderation_rules
                (type, term, normalized_term, severity, category, note, is_active, created_by, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())',
            [
                $data['type'], $data['term'], $data['normalized_term'], $data['severity'],
                $data['category'], $data['note'] ?? null, $data['is_active'] ?? 1, $request->admin['id'],
            ]
        );

        ModerationService::reset();
        AuditService::record((int) $request->admin['id'], 'moderation.rule_created', 'moderation_rule', (string) $id, null, $data, $request);

        return Response::ok(self::findRule($id), null, 201);
    }

    public static function update(Request $request): Response
    {
        $rule = self::findRule((int) ($request->params['id'] ?? 0));
        $data = self::validateRule($request->body(), true);
        $data = self::prepareTerm(array_merge($rule, $data));

        $fields = [];
        $params = [];
        foreach (['type', 'term', 'normalized_term', 'severity', 'category', 'note', 'is_active'] as $field) {
            if (array_key_exists($field, $data)) {
                $fields[] = "{$field} = ?";
                $params[] = $data[$field];
            }
        }
        $fields[] = 'updated_at = NOW()';
        $params[] = $rule['id'];
        Db::run('UPDATE moderation_rules SET ' . implode(', ', $fields) . ' WHERE id = ?', $params);

        ModerationService::reset();
        AuditService::record(
            (int) $request->admin['id'], 'moderation.rule_updated', 'moderation_rule', (string) $rule['id'],
            $rule, $data, $request
        );

        return Response::ok(self::findRule((int) $rule['id']));
    }

    public static function destroy(Request $request): Response
    {
        $rule = self::findRule((int) ($request->params['id'] ?? 0));
        Db::run('DELETE FROM moderation_rules WHERE id = ?', [$rule['id']]);
        ModerationService::reset();
        AuditService::record((int) $request->admin['id'], 'moderation.rule_deleted', 'moderation_rule', (string) $rule['id'], $rule, null, $request);

        return Response::ok(['deleted' => true]);
    }

    public static function test(Request $request): Response
    {
        $data = Validator::validate($request->body(), [
            'text' => 'required|string|min:1|max:2000',
        ], ['text' => 'متن']);

        $result = ModerationService::check((string) $data['text']);

        return Response::ok([
            'action'     => $result['action'],
            'normalized' => $result['normalized'],
            'matches'    => array_map(static fn (array $match): array => [
                'severity' => $match['severity'],
                'category' => $match['category'],
            ], $result['matches']),
        ]);
    }

    public static function logs(Request $request): Response
    {
        $pagination = Paginator::params($request, 30, 100);
        $where = ['1 = 1'];
        $params = [];

        $action = (string) $request->input('action', '');
        if (in_array($action, ['allowed', 'blocked', 'flagged'], true)) {
            $where[] = 'action = ?';
            $params[] = $action;
        }

        $channel = (string) $request->input('channel', '');
        if ($channel !== '') {
            $where[] = 'channel = ?';
            $params[] = $channel;
        }

        $whereSql = implode(' AND ', $where);
        $total = (int) Db::value("SELECT COUNT(*) FROM moderation_logs WHERE {$whereSql}", $params);
        $rows = Db::all(
            "SELECT id, user_id, admin_id, channel, field, original_text, matched_rules, action, created_at
             FROM moderation_logs WHERE {$whereSql} ORDER BY id DESC
             LIMIT {$pagination['per_page']} OFFSET {$pagination['offset']}",
            $params
        );

        return Response::ok($rows, ['pagination' => Paginator::meta($total, $pagination['page'], $pagination['per_page'])]);
    }

    public static function flaggedReports(Request $request): Response
    {
        $pagination = Paginator::params($request, 20, 100);
        $total = (int) Db::value("SELECT COUNT(*) FROM reports WHERE moderation_status = 'flagged' AND deleted_at IS NULL");
        $rows = Db::all(
            "SELECT r.id, r.public_id, r.title, r.status, r.moderation_summary, r.created_at,
                    c.name AS city_name, u.first_name, u.last_name
             FROM reports r
             JOIN cities c ON c.id = r.city_id
             JOIN users u ON u.id = r.user_id
             WHERE r.moderation_status = 'flagged' AND r.deleted_at IS NULL
             ORDER BY r.created_at DESC
             LIMIT {$pagination['per_page']} OFFSET {$pagination['offset']}"
        );

        return Response::ok($rows, ['pagination' => Paginator::meta($total, $pagination['page'], $pagination['per_page'])]);
    }

    /** @param array<string, mixed> $data */
    private static function validateRule(array $data, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';
        $validated = Validator::validate($data, [
            'type'     => "{$required}|string|in:word,phrase,regex,allow",
            'term'     => "{$required}|string|min:2|max:190",
            'severity' => "{$required}|string|in:block,review",
            'category' => "{$required}|string|min:2|max:50",
            'note'     => 'nullable|string|max:255',
            'is_active'=> 'nullable|boolean',
        ], [
            'type' => 'نوع', 'term' => 'عبارت', 'severity' => 'شدت', 'category' => 'دسته',
        ]);

        return $validated;
    }

    /** @param array<string, mixed> $data */
    private static function prepareTerm(array $data): array
    {
        if (($data['type'] ?? '') === 'regex') {
            $pattern = '~' . str_replace('~', '\\~', (string) $data['term']) . '~iu';
            if (@preg_match($pattern, '') === false) {
                throw new HttpException(422, 'INVALID_REGEX', 'الگوی عبارات منظم معتبر نیست.');
            }
            $data['normalized_term'] = (string) $data['term'];
        } else {
            $normalized = PersianText::normalize((string) $data['term']);
            if ($normalized === '') {
                throw new HttpException(422, 'INVALID_TERM', 'عبارت وارد‌شده معتبر نیست.');
            }
            $data['normalized_term'] = $normalized;
        }

        return $data;
    }

    /** @return array<string, mixed> */
    private static function findRule(int $id): array
    {
        $rule = Db::one('SELECT * FROM moderation_rules WHERE id = ?', [$id]);
        if ($rule === null) {
            throw new HttpException(404, 'RULE_NOT_FOUND', 'قاعده پیدا نشد.');
        }

        return $rule;
    }
}

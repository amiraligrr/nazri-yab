<?php

declare(strict_types=1);

namespace NazriYab\Services;

use NazriYab\Core\Db;
use NazriYab\Core\HttpException;
use NazriYab\Core\Paginator;
use NazriYab\Core\Request;
use NazriYab\Support\Ids;
use NazriYab\Support\Presenter;

final class SupportService
{
    /**
     * @param array<string, mixed>|null $user
     * @return array<string, mixed>
     */
    public static function create(string $subject, string $message, ?string $name, ?array $user, Request $request): array
    {
        $moderation = ModerationService::checkFields('support', [
            'subject' => $subject,
            'message' => $message,
            'name'    => $name,
        ], $user['id'] ?? null);

        if ($moderation['action'] === 'blocked') {
            throw new HttpException(422, 'CONTENT_NOT_ALLOWED', ModerationService::CONTENT_ERROR_MESSAGE);
        }

        $publicId = Ids::publicId();
        Db::insert(
            'INSERT INTO support_messages (public_id, user_id, name, subject, message, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, "open", NOW(), NOW())',
            [
                $publicId,
                $user['id'] ?? null,
                $name !== null && trim($name) !== '' ? mb_substr(trim($name), 0, 80) : null,
                mb_substr($subject, 0, 120),
                mb_substr($message, 0, 4000),
            ]
        );

        return ['public_id' => $publicId, 'status' => 'open', 'created_at' => date('Y-m-d H:i:s')];
    }

    /** @return array{items:array<int,array<string,mixed>>,meta:array<string,mixed>} */
    public static function listForUser(int $userId, Request $request): array
    {
        $pagination = Paginator::params($request, 20, 50);
        $total = (int) Db::value('SELECT COUNT(*) FROM support_messages WHERE user_id = ?', [$userId]);
        $rows = Db::all(
            "SELECT public_id, subject, message, status, reply, replied_at, created_at
             FROM support_messages WHERE user_id = ?
             ORDER BY created_at DESC LIMIT {$pagination['per_page']} OFFSET {$pagination['offset']}",
            [$userId]
        );

        return [
            'items' => $rows,
            'meta'  => ['pagination' => Paginator::meta($total, $pagination['page'], $pagination['per_page'])],
        ];
    }

    /** @return array<string, mixed> */
    public static function findForUser(string $publicId, int $userId): array
    {
        $row = Db::one(
            'SELECT public_id, subject, message, status, reply, replied_at, created_at
             FROM support_messages WHERE public_id = ? AND user_id = ?',
            [Ids::normalizePublicId($publicId), $userId]
        );

        if ($row === null) {
            throw new HttpException(404, 'SUPPORT_NOT_FOUND', 'پیام پشتیبانی پیدا نشد.');
        }

        return $row;
    }
}

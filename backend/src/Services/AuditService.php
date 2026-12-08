<?php

declare(strict_types=1);

namespace NazriYab\Services;

use NazriYab\Core\Db;
use NazriYab\Core\Request;

final class AuditService
{
    /** @param array<string, mixed>|null $before */
    public static function record(
        ?int $adminId,
        string $action,
        string $entityType,
        ?string $entityId = null,
        ?array $before = null,
        ?array $after = null,
        ?Request $request = null,
    ): void {
        Db::insert(
            'INSERT INTO admin_audit_logs
                (admin_id, action, entity_type, entity_id, before_json, after_json, ip_hash, user_agent, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())',
            [
                $adminId,
                mb_substr($action, 0, 80),
                mb_substr($entityType, 0, 60),
                $entityId !== null ? mb_substr($entityId, 0, 60) : null,
                $before !== null ? json_encode($before, JSON_UNESCAPED_UNICODE) : null,
                $after !== null ? json_encode($after, JSON_UNESCAPED_UNICODE) : null,
                $request?->ipHash(),
                $request?->userAgent,
            ]
        );
    }
}

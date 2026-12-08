<?php

declare(strict_types=1);

namespace NazriYab\Services;

use NazriYab\Core\Config;
use NazriYab\Core\Db;
use NazriYab\Core\Request;
use NazriYab\Core\Response;

final class IdempotencyService
{
    public static function keyHash(Request $request, string $scope): ?string
    {
        $key = $request->idempotencyKey();
        if ($key === null) {
            return null;
        }

        return hash_hmac('sha256', $key, Config::appKey() . '|' . $scope);
    }

    public static function find(string $keyHash, string $endpoint): ?Response
    {
        $row = Db::one(
            'SELECT response_status, response_json FROM idempotency_keys
             WHERE key_hash = ? AND endpoint = ? AND expires_at > NOW() LIMIT 1',
            [$keyHash, $endpoint]
        );

        if ($row === null) {
            return null;
        }

        return new Response((int) $row['response_status'], [
            'Content-Type' => 'application/json; charset=utf-8',
        ], (string) $row['response_json']);
    }

    public static function store(string $keyHash, string $scope, string $endpoint, Response $response): void
    {
        if ($response->status >= 500) {
            return;
        }

        Db::run(
            'INSERT INTO idempotency_keys
                (key_hash, scope, endpoint, response_status, response_json, created_at, expires_at)
             VALUES (?, ?, ?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 24 HOUR))
             ON DUPLICATE KEY UPDATE response_status = VALUES(response_status),
                                     response_json = VALUES(response_json),
                                     expires_at = VALUES(expires_at)',
            [$keyHash, mb_substr($scope, 0, 120), $endpoint, $response->status, $response->body]
        );
    }
}

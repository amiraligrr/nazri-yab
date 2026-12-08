<?php

declare(strict_types=1);

namespace NazriYab\Services;

use NazriYab\Core\Config;
use NazriYab\Core\Db;
use NazriYab\Core\HttpException;
use NazriYab\Core\Log;
use NazriYab\Core\Request;

final class AdminAuthService
{
    private const IDLE_TTL_SECONDS = 3600;
    private const ABSOLUTE_TTL_SECONDS = 43200; // 12 hours

    /**
     * @return array{admin:array<string,mixed>,token:string,expires_at:string}
     */
    public static function login(string $username, string $password, Request $request): array
    {
        $admin = Db::one(
            'SELECT * FROM admin_users WHERE username = ? AND deleted_at IS NULL LIMIT 1',
            [strtolower(trim($username))]
        );

        // Always run a hash verification to keep timing uniform.
        $hash = $admin['password_hash'] ?? '$argon2id$v=19$m=65536,t=4,p=1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
        $valid = password_verify($password, $hash);

        if ($admin === null || !$valid || !(bool) $admin['is_active']) {
            Log::warning('admin_auth', 'Failed admin login attempt.', [
                'username'  => $username,
                'ip_hash'   => $request->ipHash(),
                'user_agent'=> $request->userAgent,
            ]);
            throw new HttpException(401, 'INVALID_CREDENTIALS', 'نام کاربری یا رمز عبور نادرست است.');
        }

        if (password_needs_rehash((string) $admin['password_hash'], PASSWORD_ARGON2ID)) {
            Db::run(
                'UPDATE admin_users SET password_hash = ? WHERE id = ?',
                [password_hash($password, PASSWORD_ARGON2ID), $admin['id']]
            );
        }

        $token = 'adm_' . bin2hex(random_bytes(32));
        $hashToken = hash_hmac('sha256', $token, Config::appKey());
        $expiresAt = date('Y-m-d H:i:s', time() + self::IDLE_TTL_SECONDS);
        $absoluteExpiresAt = date('Y-m-d H:i:s', time() + self::ABSOLUTE_TTL_SECONDS);

        Db::insert(
            'INSERT INTO admin_sessions
                (admin_id, token_hash, user_agent, ip_hash, created_at, last_used_at, expires_at, absolute_expires_at)
             VALUES (?, ?, ?, ?, NOW(), NOW(), ?, ?)',
            [$admin['id'], $hashToken, $request->userAgent, $request->ipHash(), $expiresAt, $absoluteExpiresAt]
        );

        Db::run('UPDATE admin_users SET last_login_at = NOW() WHERE id = ?', [$admin['id']]);

        AuditService::record((int) $admin['id'], 'admin.login', 'admin', (string) $admin['id'], null, null, $request);
        Log::info('admin_auth', 'Admin logged in.', ['admin_id' => $admin['id']]);

        return [
            'admin'      => self::present($admin),
            'token'      => $token,
            'expires_at' => $expiresAt,
        ];
    }

    /** @return array{admin:array<string,mixed>,session:array<string,mixed>} */
    public static function authenticate(string $token): array
    {
        if (!str_starts_with($token, 'adm_') || strlen($token) < 40) {
            throw new HttpException(401, 'UNAUTHENTICATED', 'ابتدا وارد پنل مدیریت شوید.');
        }

        $hash = hash_hmac('sha256', $token, Config::appKey());
        $session = Db::one('SELECT * FROM admin_sessions WHERE token_hash = ? AND revoked_at IS NULL LIMIT 1', [$hash]);

        if ($session === null) {
            throw new HttpException(401, 'INVALID_SESSION', 'نشست مدیریت معتبر نیست.');
        }

        $now = time();
        if (strtotime((string) $session['expires_at']) < $now || strtotime((string) $session['absolute_expires_at']) < $now) {
            throw new HttpException(401, 'SESSION_EXPIRED', 'نشست مدیریت منقضی شده است. دوباره وارد شوید.');
        }

        $admin = Db::one('SELECT * FROM admin_users WHERE id = ? AND deleted_at IS NULL LIMIT 1', [$session['admin_id']]);
        if ($admin === null || !(bool) $admin['is_active']) {
            throw new HttpException(401, 'ADMIN_DISABLED', 'حساب مدیریت فعال نیست.');
        }

        $newExpiry = min(
            time() + self::IDLE_TTL_SECONDS,
            strtotime((string) $session['absolute_expires_at'])
        );
        Db::run(
            'UPDATE admin_sessions SET last_used_at = NOW(), expires_at = ? WHERE id = ?',
            [date('Y-m-d H:i:s', $newExpiry), $session['id']]
        );

        return [
            'admin'   => self::present($admin),
            'session' => ['id' => (int) $session['id'], 'expires_at' => date('Y-m-d H:i:s', $newExpiry)],
        ];
    }

    public static function revoke(string $token): void
    {
        $hash = hash_hmac('sha256', $token, Config::appKey());
        Db::run('UPDATE admin_sessions SET revoked_at = NOW() WHERE token_hash = ? AND revoked_at IS NULL', [$hash]);
    }

    /** @param array<string, mixed> $admin */
    public static function present(array $admin): array
    {
        return [
            'id'           => (int) $admin['id'],
            'username'     => $admin['username'],
            'display_name' => $admin['display_name'],
            'role'         => $admin['role'],
            'last_login_at'=> $admin['last_login_at'],
        ];
    }

    public static function create(string $username, string $password, string $displayName): int
    {
        $username = strtolower(trim($username));
        if (preg_match('/^[a-z0-9._-]{3,40}$/', $username) !== 1) {
            throw new \InvalidArgumentException('Username must be 3-40 characters: a-z, 0-9, dot, dash, underscore.');
        }

        if (strlen($password) < 10) {
            throw new \InvalidArgumentException('Admin password must be at least 10 characters.');
        }

        $exists = Db::value('SELECT id FROM admin_users WHERE username = ?', [$username]);
        if ($exists !== null) {
            throw new \RuntimeException('An admin with this username already exists.');
        }

        return Db::insert(
            'INSERT INTO admin_users (username, display_name, password_hash, role, is_active, created_at)
             VALUES (?, ?, ?, "super_admin", 1, NOW())',
            [$username, $displayName !== '' ? $displayName : $username, password_hash($password, PASSWORD_ARGON2ID)]
        );
    }
}

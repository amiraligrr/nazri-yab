<?php

declare(strict_types=1);

namespace NazriYab\Services;

use NazriYab\Core\Config;
use NazriYab\Core\Db;
use NazriYab\Core\HttpException;
use NazriYab\Core\Log;
use NazriYab\Core\Request;

final class AuthService
{
    private const SESSION_TTL_DAYS = 180;
    private const ABSOLUTE_TTL_DAYS = 365;

    public static function normalizePhone(string $phone): string
    {
        $digits = preg_replace('/[^0-9]/', '', $phone) ?? '';
        $digits = preg_replace('/^(?:0098|98)/', '0', $digits) ?? $digits;

        return $digits;
    }

    /**
     * @param array{first_name:string,last_name:string,age:int,phone:string,province_id:int,city_id:int,terms_accepted:bool,privacy_accepted:bool} $data
     * @return array{user:array<string,mixed>,token:string,expires_at:string}
     */
    public static function register(array $data, Request $request): array
    {
        $phone = self::normalizePhone($data['phone']);
        if (preg_match('/^09[0-9]{9}$/', $phone) !== 1) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'اطلاعات وارد شده معتبر نیست.', [
                'phone' => 'شماره موبایل معتبر نیست. قالب درست: 09XXXXXXXXX',
            ]);
        }

        $city = Db::one(
            'SELECT c.id, c.province_id, c.name AS city_name, p.name AS province_name
             FROM cities c JOIN provinces p ON p.id = c.province_id
             WHERE c.id = ? AND c.is_active = 1 AND p.is_active = 1',
            [$data['city_id']]
        );

        if ($city === null || (int) $city['province_id'] !== (int) $data['province_id']) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'اطلاعات وارد شده معتبر نیست.', [
                'city_id' => 'شهر انتخاب‌شده با استان هم‌خوانی ندارد.',
            ]);
        }

        if (!$data['terms_accepted'] || !$data['privacy_accepted']) {
            throw new HttpException(422, 'TERMS_REQUIRED', 'برای ادامه باید قوانین و سیاست حریم خصوصی را بپذیرید.');
        }

        $termsVersion = SettingService::currentLegalVersion('terms');
        $privacyVersion = SettingService::currentLegalVersion('privacy');
        if ($termsVersion === null || $privacyVersion === null) {
            throw new HttpException(503, 'LEGAL_NOT_READY', 'متن قوانین هنوز آماده نیست. لطفاً بعداً تلاش کنید.');
        }

        $existing = Db::one('SELECT id FROM users WHERE phone = ? LIMIT 1', [$phone]);
        if ($existing !== null) {
            throw new HttpException(
                409,
                'PHONE_EXISTS',
                'حسابی با این شماره وجود دارد. به دلیل نبود تأیید پیامکی، بازیابی خودکار حساب امکان‌پذیر نیست؛ لطفاً با پشتیبانی تماس بگیرید.',
                null,
                'ورود با شماره موبایل به‌صورت امن ممکن نیست.'
            );
        }

        $moderation = ModerationService::checkFields('register', [
            'first_name' => $data['first_name'],
            'last_name'  => $data['last_name'],
        ]);
        if ($moderation['action'] === 'blocked') {
            throw new HttpException(422, 'CONTENT_NOT_ALLOWED', ModerationService::CONTENT_ERROR_MESSAGE);
        }

        return Db::transaction(static function () use ($data, $phone, $termsVersion, $privacyVersion, $request, $city): array {
            $userId = Db::insert(
                'INSERT INTO users
                    (first_name, last_name, age, phone, province_id, city_id, phone_verified,
                     terms_version, privacy_version, terms_accepted_at, privacy_accepted_at,
                     last_active_at, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, NOW(), NOW(), NOW(), NOW(), NOW())',
                [
                    $data['first_name'],
                    $data['last_name'],
                    $data['age'],
                    $phone,
                    $data['province_id'],
                    $data['city_id'],
                    $termsVersion,
                    $privacyVersion,
                ]
            );

            $session = self::createSession($userId, $request);

            Log::info('auth', 'User registered.', ['user_id' => $userId, 'city_id' => $city['id'], 'platform' => $session['platform']]);

            return [
                'user'       => self::findUser($userId) ?? [],
                'token'      => $session['token'],
                'expires_at' => $session['expires_at'],
            ];
        });
    }

    /** @return array{token:string,expires_at:string,platform:string} */
    public static function createSession(int $userId, Request $request): array
    {
        $token = 'nz_' . bin2hex(random_bytes(32));
        $hash = hash_hmac('sha256', $token, Config::appKey());
        $platform = in_array($request->string('platform'), ['android', 'web'], true)
            ? (string) $request->string('platform')
            : 'unknown';
        $deviceLabel = $request->string('device_label');
        $appVersion = $request->string('app_version');
        $expiresAt = date('Y-m-d H:i:s', strtotime('+' . self::SESSION_TTL_DAYS . ' days'));
        $absoluteExpiresAt = date('Y-m-d H:i:s', strtotime('+' . self::ABSOLUTE_TTL_DAYS . ' days'));

        Db::insert(
            'INSERT INTO user_sessions
                (user_id, token_hash, device_label, platform, app_version, user_agent, ip_hash,
                 created_at, last_used_at, expires_at, absolute_expires_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW(), ?, ?)',
            [
                $userId,
                $hash,
                $deviceLabel !== null ? mb_substr($deviceLabel, 0, 120) : null,
                $platform,
                $appVersion !== null ? mb_substr($appVersion, 0, 20) : null,
                $request->userAgent,
                $request->ipHash(),
                $expiresAt,
                $absoluteExpiresAt,
            ]
        );

        return ['token' => $token, 'expires_at' => $expiresAt, 'platform' => $platform];
    }

    /** @return array{user:array<string,mixed>,session:array<string,mixed>} */
    public static function authenticate(string $token): array
    {
        if (!str_starts_with($token, 'nz_') || strlen($token) < 40) {
            throw new HttpException(401, 'UNAUTHENTICATED', 'برای این کار باید وارد حساب خود شوید.');
        }

        $hash = hash_hmac('sha256', $token, Config::appKey());
        $session = Db::one(
            'SELECT * FROM user_sessions WHERE token_hash = ? AND revoked_at IS NULL LIMIT 1',
            [$hash]
        );

        if ($session === null) {
            throw new HttpException(401, 'INVALID_SESSION', 'نشست شما معتبر نیست. لطفاً دوباره وارد شوید.');
        }

        $now = time();
        if (strtotime((string) $session['expires_at']) < $now || strtotime((string) $session['absolute_expires_at']) < $now) {
            throw new HttpException(401, 'SESSION_EXPIRED', 'نشست شما منقضی شده است. لطفاً دوباره وارد شوید.');
        }

        $user = Db::one(
            'SELECT u.*, c.name AS city_name, p.name AS province_name
             FROM users u
             JOIN cities c ON c.id = u.city_id
             JOIN provinces p ON p.id = u.province_id
             WHERE u.id = ? AND u.deleted_at IS NULL LIMIT 1',
            [$session['user_id']]
        );
        if ($user === null) {
            throw new HttpException(401, 'INVALID_SESSION', 'حساب کاربری در دسترس نیست.');
        }

        if ($user['status'] === 'blocked') {
            throw new HttpException(403, 'ACCOUNT_BLOCKED', 'حساب شما مسدود شده است. برای پیگیری با پشتیبانی تماس بگیرید.');
        }

        $lastUsed = strtotime((string) $session['last_used_at']);
        if ($lastUsed < $now - 300) {
            $newExpiry = min(
                strtotime('+' . self::SESSION_TTL_DAYS . ' days'),
                strtotime((string) $session['absolute_expires_at'])
            );
            Db::run(
                'UPDATE user_sessions SET last_used_at = NOW(), expires_at = ? WHERE id = ?',
                [date('Y-m-d H:i:s', $newExpiry), $session['id']]
            );
            Db::run('UPDATE users SET last_active_at = NOW() WHERE id = ?', [$user['id']]);
        }

        return [
            'user'    => self::presentUser($user, true),
            'session' => [
                'id'         => (int) $session['id'],
                'created_at' => $session['created_at'],
                'expires_at' => $session['expires_at'],
            ],
        ];
    }

    public static function revokeCurrent(string $token): void
    {
        $hash = hash_hmac('sha256', $token, Config::appKey());
        Db::run('UPDATE user_sessions SET revoked_at = NOW() WHERE token_hash = ? AND revoked_at IS NULL', [$hash]);
    }

    /** @return array<int, array<string, mixed>> */
    public static function sessions(int $userId): array
    {
        $rows = Db::all(
            'SELECT id, device_label, platform, app_version, created_at, last_used_at, expires_at
             FROM user_sessions
             WHERE user_id = ? AND revoked_at IS NULL AND expires_at > NOW()
             ORDER BY last_used_at DESC',
            [$userId]
        );

        return array_map(static fn (array $row): array => [
            'id'           => (int) $row['id'],
            'device_label' => $row['device_label'],
            'platform'     => $row['platform'],
            'app_version'  => $row['app_version'],
            'created_at'   => $row['created_at'],
            'last_used_at' => $row['last_used_at'],
            'expires_at'   => $row['expires_at'],
        ], $rows);
    }

    public static function revokeSession(int $userId, int $sessionId): bool
    {
        $statement = Db::run(
            'UPDATE user_sessions SET revoked_at = NOW() WHERE id = ? AND user_id = ? AND revoked_at IS NULL',
            [$sessionId, $userId]
        );

        return $statement->rowCount() > 0;
    }

    public static function revokeAll(int $userId, ?int $exceptSessionId = null): int
    {
        $sql = 'UPDATE user_sessions SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL';
        $params = [$userId];
        if ($exceptSessionId !== null) {
            $sql .= ' AND id <> ?';
            $params[] = $exceptSessionId;
        }

        return Db::run($sql, $params)->rowCount();
    }

    /** @return array<string, mixed>|null */
    public static function findUser(int $userId): ?array
    {
        $user = Db::one(
            'SELECT u.*, c.name AS city_name, p.name AS province_name
             FROM users u
             JOIN cities c ON c.id = u.city_id
             JOIN provinces p ON p.id = u.province_id
             WHERE u.id = ? AND u.deleted_at IS NULL',
            [$userId]
        );

        return $user === null ? null : self::presentUser($user, true);
    }

    /** @param array<string, mixed> $user */
    public static function presentUser(array $user, bool $self = false): array
    {
        $payload = [
            'id'             => (int) $user['id'],
            'first_name'     => $user['first_name'],
            'last_name'      => $user['last_name'],
            'age'            => (int) $user['age'],
            'phone_verified' => (bool) $user['phone_verified'],
            'province'       => ['id' => (int) $user['province_id'], 'name' => $user['province_name'] ?? null],
            'city'           => ['id' => (int) $user['city_id'], 'name' => $user['city_name'] ?? null],
            'created_at'     => $user['created_at'] ?? null,
            'last_active_at' => $user['last_active_at'] ?? null,
        ];

        if ($self) {
            $payload['phone'] = $user['phone'];
        }

        return $payload;
    }
}

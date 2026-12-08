<?php

declare(strict_types=1);

namespace NazriYab\Core;

final class RateLimiter
{
    /**
     * Increments the counter for the given bucket and time window.
     *
     * @return array{hits:int,limit:int,remaining:int,retry_after:int,allowed:bool}
     */
    public static function hit(string $bucket, string $identity, int $limit, int $windowSeconds): array
    {
        $windowSeconds = max(1, $windowSeconds);
        $now = time();
        $windowStart = intdiv($now, $windowSeconds) * $windowSeconds;
        $key = hash('sha256', $bucket . '|' . $identity . '|' . $windowStart);
        $startsAt = date('Y-m-d H:i:s', $windowStart);
        $expiresAt = date('Y-m-d H:i:s', $windowStart + $windowSeconds + 60);

        Db::run(
            'INSERT INTO rate_limits (bucket, window_start, hits, expires_at)
             VALUES (?, ?, 1, ?)
             ON DUPLICATE KEY UPDATE hits = hits + 1',
            [$key, $startsAt, $expiresAt]
        );

        $hits = (int) Db::value('SELECT hits FROM rate_limits WHERE bucket = ?', [$key]);
        $retryAfter = max(1, $windowStart + $windowSeconds - $now);

        if (random_int(1, 200) === 1) {
            Db::run('DELETE FROM rate_limits WHERE expires_at < NOW() LIMIT 500');
        }

        return [
            'hits'        => $hits,
            'limit'       => $limit,
            'remaining'   => max(0, $limit - $hits),
            'retry_after' => $retryAfter,
            'allowed'     => $hits <= $limit,
        ];
    }

    public static function identity(Request $request, string $mode): string
    {
        if ($mode === 'user' && $request->user !== null) {
            return 'u:' . $request->user['id'];
        }

        if ($mode === 'user_or_ip' && $request->user !== null) {
            return 'u:' . $request->user['id'];
        }

        return 'ip:' . ($request->ip ?? 'unknown');
    }
}

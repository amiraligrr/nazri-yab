<?php

declare(strict_types=1);

namespace NazriYab\Core;

final class MiddlewareRateLimit implements Middleware
{
    public function __construct(
        private readonly string $bucket,
        private readonly int $limit,
        private readonly int $windowSeconds,
        private readonly string $identity = 'ip',
    ) {
    }

    public function handle(Request $request, callable $next): Response
    {
        $result = RateLimiter::hit(
            $this->bucket,
            RateLimiter::identity($request, $this->identity),
            $this->limit,
            $this->windowSeconds
        );

        if (!$result['allowed']) {
            return Response::error(
                'RATE_LIMITED',
                'تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.',
                429,
                ['retry_after' => $result['retry_after']]
            )->withHeader('Retry-After', (string) $result['retry_after']);
        }

        return $next($request);
    }
}

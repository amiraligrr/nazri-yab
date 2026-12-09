<?php

declare(strict_types=1);

namespace NazriYab\Core;

use Throwable;

final class App
{
    public static function run(Request $request): void
    {
        $started = microtime(true);
        $response = null;

        try {
            $origin = $request->header('origin');
            if ($request->method === 'OPTIONS') {
                $response = new Response(204, self::corsHeaders($origin, true));
            } else {
                self::assertConfigured();
                $router = new Router();
                $register = require NAZRIYAB_BACKEND . '/routes/api.php';
                $register($router);
                $response = $router->dispatch($request);
            }
        } catch (HttpException $exception) {
            $response = $exception->toResponse();
        } catch (Throwable $exception) {
            Log::error('app', 'Unhandled exception: ' . $exception->getMessage(), [
                'type'   => $exception::class,
                'path'   => $request->path,
                'method' => $request->method,
                'trace'  => Config::debug() ? $exception->getTraceAsString() : null,
            ]);

            $response = Response::error(
                'INTERNAL_ERROR',
                'خطای غیرمنتظره‌ای رخ داد. لطفاً دوباره تلاش کنید.',
                500,
                null,
                Config::debug() ? $exception->getMessage() : null
            );
        }

        $headers = [
            'X-Content-Type-Options' => 'nosniff',
            'Referrer-Policy'        => 'strict-origin-when-cross-origin',
            'X-Frame-Options'        => 'SAMEORIGIN',
            'Cache-Control'          => 'no-store, max-age=0',
            'X-Request-Id'           => Log::requestId(),
            'Server-Timing'          => 'app;dur=' . round((microtime(true) - $started) * 1000, 1),
        ];

        foreach (self::corsHeaders($request->header('origin'), false) as $name => $value) {
            $headers[$name] = $value;
        }

        foreach ($headers as $name => $value) {
            if (!isset($response->headers[$name])) {
                $response->headers[$name] = $value;
            }
        }

        $response->send();
    }

    private static function assertConfigured(): void
    {
        $env = (string) Config::get('env', 'production');
        $key = Config::appKey();

        if (strlen($key) < 32) {
            Log::error('config', 'APP_KEY is missing or too short.');
            throw new HttpException(
                503,
                'NOT_CONFIGURED',
                'سامانه هنوز پیکربندی نشده است.',
                null,
                'APP_KEY را در فایل .env تنظیم کنید (php scripts/generate_key.php).'
            );
        }

        if ($env === 'production' && Config::debug()) {
            Log::warning('config', 'APP_DEBUG must be false in production.');
        }
    }

    /** @return array<string, string> */
    private static function corsHeaders(?string $origin, bool $preflight): array
    {
        if ($origin === null) {
            return [];
        }

        $allowed = (array) Config::get('cors', []);
        if (!in_array($origin, $allowed, true)) {
            return [];
        }

        $headers = [
            'Access-Control-Allow-Origin' => $origin,
            'Vary'                        => 'Origin',
        ];

        if ($preflight) {
            $headers['Access-Control-Allow-Methods']  = 'GET, POST, PATCH, PUT, DELETE, OPTIONS';
            $headers['Access-Control-Allow-Headers']  = 'Authorization, X-Auth-Token, Content-Type, Idempotency-Key, X-Requested-With, Accept';
            $headers['Access-Control-Expose-Headers'] = 'X-Request-Id';
            $headers['Access-Control-Max-Age']        = '600';
        }

        return $headers;
    }
}

<?php

declare(strict_types=1);

namespace NazriYab\Core;

use Throwable;

final class Log
{
    private static string $directory = '';
    private static string $requestId = '';

    public static function init(string $directory): void
    {
        self::$directory = rtrim($directory, '/');
        self::$requestId = self::newRequestId();
    }

    public static function requestId(): string
    {
        return self::$requestId !== '' ? self::$requestId : self::newRequestId();
    }

    private static function newRequestId(): string
    {
        $bytes = random_bytes(16);
        $bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
        $bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);

        return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($bytes), 4));
    }

    /** @param array<string, mixed> $context */
    public static function info(string $channel, string $message, array $context = []): void
    {
        self::write('info', $channel, $message, $context);
    }

    /** @param array<string, mixed> $context */
    public static function warning(string $channel, string $message, array $context = []): void
    {
        self::write('warning', $channel, $message, $context);
    }

    /** @param array<string, mixed> $context */
    public static function error(string $channel, string $message, array $context = []): void
    {
        self::write('error', $channel, $message, $context);
    }

    /**
     * @param array<string, mixed> $context
     */
    public static function write(string $level, string $channel, string $message, array $context = []): void
    {
        $record = [
            'ts'         => date('c'),
            'level'      => $level,
            'channel'    => $channel,
            'message'    => mb_substr($message, 0, 1000),
            'request_id' => self::requestId(),
            'context'    => self::scrub($context),
        ];

        try {
            if (self::$directory !== '' && is_dir(self::$directory)) {
                $line = json_encode($record, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . PHP_EOL;
                @file_put_contents(
                    self::$directory . '/app-' . date('Y-m-d') . '.log',
                    $line,
                    FILE_APPEND | LOCK_EX
                );
            }
        } catch (Throwable) {
            // Logging must never break the request.
        }

        if (in_array($level, ['warning', 'error', 'critical'], true)) {
            try {
                Db::insert(
                    'INSERT INTO system_logs (level, channel, message, context_json, request_id, created_at)
                     VALUES (?, ?, ?, ?, ?, NOW())',
                    [
                        $level,
                        mb_substr($channel, 0, 50),
                        mb_substr($message, 0, 500),
                        json_encode(self::scrub($context), JSON_UNESCAPED_UNICODE) ?: null,
                        self::requestId(),
                    ]
                );
            } catch (Throwable) {
                // Database may be unavailable; the file log above still works.
            }
        }
    }

    /**
     * Removes values that must never reach logs.
     *
     * @param array<string, mixed> $context
     * @return array<string, mixed>
     */
    public static function scrub(array $context): array
    {
        $blocked = ['password', 'password_hash', 'token', 'authorization', 'secret', 'signature', 'purchase_token', 'api_key'];

        foreach ($context as $key => $value) {
            $lower = strtolower((string) $key);
            foreach ($blocked as $needle) {
                if (str_contains($lower, $needle)) {
                    $context[$key] = '[redacted]';
                    continue 2;
                }
            }
            if (is_array($value)) {
                $context[$key] = self::scrub($value);
            }
        }

        return $context;
    }
}

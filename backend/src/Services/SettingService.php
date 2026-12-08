<?php

declare(strict_types=1);

namespace NazriYab\Services;

use NazriYab\Core\Db;

final class SettingService
{
    /** @var array<string, string>|null */
    private static ?array $cache = null;

    /** @return array<string, string> */
    public static function all(): array
    {
        if (self::$cache === null) {
            self::$cache = [];
            try {
                foreach (Db::all('SELECT setting_key, setting_value FROM app_settings') as $row) {
                    self::$cache[(string) $row['setting_key']] = (string) $row['setting_value'];
                }
            } catch (\Throwable) {
                self::$cache = [];
            }
        }

        return self::$cache;
    }

    public static function get(string $key, mixed $default = null): mixed
    {
        $all = self::all();

        return array_key_exists($key, $all) ? $all[$key] : $default;
    }

    public static function bool(string $key, bool $default = false): bool
    {
        $value = self::get($key);
        if ($value === null || $value === '') {
            return $default;
        }

        return filter_var($value, FILTER_VALIDATE_BOOL);
    }

    public static function int(string $key, int $default = 0): int
    {
        $value = self::get($key);
        if ($value === null || !is_numeric($value)) {
            return $default;
        }

        return (int) $value;
    }

    public static function float(string $key, float $default = 0.0): float
    {
        $value = self::get($key);
        if ($value === null || !is_numeric($value)) {
            return $default;
        }

        return (float) $value;
    }

    public static function set(string $key, mixed $value, ?int $adminId = null): void
    {
        $encoded = is_bool($value) ? ($value ? 'true' : 'false') : (string) $value;

        Db::run(
            'INSERT INTO app_settings (setting_key, setting_value, updated_by, updated_at)
             VALUES (?, ?, ?, NOW())
             ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value),
                                     updated_by = VALUES(updated_by),
                                     updated_at = NOW()',
            [$key, $encoded, $adminId]
        );

        self::$cache = null;
    }

    /** @return array<string, string> */
    public static function publicSettings(): array
    {
        $settings = [];
        foreach (Db::all('SELECT setting_key, setting_value FROM app_settings WHERE is_public = 1') as $row) {
            $settings[(string) $row['setting_key']] = (string) $row['setting_value'];
        }

        return $settings;
    }

    public static function currentLegalVersion(string $type): ?string
    {
        $version = Db::value(
            'SELECT version FROM legal_documents WHERE type = ? AND is_active = 1 ORDER BY id DESC LIMIT 1',
            [$type]
        );

        return $version === null ? null : (string) $version;
    }

    public static function reset(): void
    {
        self::$cache = null;
    }
}

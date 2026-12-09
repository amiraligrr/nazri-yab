<?php

declare(strict_types=1);

namespace NazriYab\Services;

use NazriYab\Core\Db;

final class Migrator
{
    /**
     * Applies all pending .sql files in lexicographic order.
     *
     * @return array{applied:array<int,string>,skipped:array<int,string>,warnings:array<int,string>}
     */
    public static function run(string $directory): array
    {
        $directory = rtrim($directory, '/');
        if (!is_dir($directory)) {
            throw new \RuntimeException("Migration directory not found: {$directory}");
        }

        Db::run(
            'CREATE TABLE IF NOT EXISTS schema_migrations (
                version VARCHAR(190) NOT NULL PRIMARY KEY,
                checksum CHAR(64) NOT NULL,
                applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
        );

        $locked = Db::value("SELECT GET_LOCK('nazriyab_migrations', 15)");
        if ((string) $locked !== '1') {
            throw new \RuntimeException('Could not acquire the migration lock. Another process may be running.');
        }

        $applied = [];
        $skipped = [];
        $warnings = [];

        try {
            $files = glob($directory . '/*.sql') ?: [];
            sort($files, SORT_STRING);

            foreach ($files as $file) {
                $version = basename($file);
                $sql = (string) file_get_contents($file);
                $checksum = hash('sha256', $sql);
                $existing = Db::one('SELECT checksum FROM schema_migrations WHERE version = ?', [$version]);

                if ($existing !== null) {
                    if (!hash_equals((string) $existing['checksum'], $checksum)) {
                        $warnings[] = "{$version} has changed after being applied; it will not be re-run.";
                    }
                    $skipped[] = $version;
                    continue;
                }

                foreach (self::splitStatements($sql) as $statement) {
                    Db::run($statement);
                }

                Db::run(
                    'INSERT INTO schema_migrations (version, checksum, applied_at) VALUES (?, ?, NOW())',
                    [$version, $checksum]
                );
                $applied[] = $version;
            }
        } finally {
            Db::value("SELECT RELEASE_LOCK('nazriyab_migrations')");
        }

        return ['applied' => $applied, 'skipped' => $skipped, 'warnings' => $warnings];
    }

    /** @return array<int, string> */
    private static function splitStatements(string $sql): array
    {
        // Remove full-line comments; keep everything else (including Persian text).
        $sql = preg_replace('/^\s*--.*$/m', '', $sql) ?? $sql;
        $parts = preg_split('/;\s*(?:\r?\n|$)/', $sql) ?: [];
        $statements = [];

        foreach ($parts as $part) {
            $part = trim($part);
            if ($part !== '') {
                $statements[] = $part;
            }
        }

        return $statements;
    }
}

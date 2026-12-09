<?php

declare(strict_types=1);

use NazriYab\Services\Migrator;

require __DIR__ . '/../bootstrap.php';

$directory = dirname(__DIR__, 2) . '/database/migrations';

try {
    $result = Migrator::run($directory);
    echo "Migrations finished.\n";
    echo 'Applied: ' . (count($result['applied']) ? implode(', ', $result['applied']) : 'none') . "\n";
    echo 'Skipped: ' . (count($result['skipped']) ? implode(', ', $result['skipped']) : 'none') . "\n";
    foreach ($result['warnings'] as $warning) {
        echo "WARNING: {$warning}\n";
    }
    exit(0);
} catch (Throwable $exception) {
    fwrite(STDERR, 'Migration failed: ' . $exception->getMessage() . "\n");
    exit(1);
}

<?php

declare(strict_types=1);

use NazriYab\Services\AdminAuthService;

require __DIR__ . '/../bootstrap.php';

$options = getopt('', ['username:', 'password:', 'name::']);
$username = $options['username'] ?? getenv('ADMIN_USERNAME') ?: null;
$password = $options['password'] ?? getenv('ADMIN_PASSWORD') ?: null;
$name = $options['name'] ?? getenv('ADMIN_NAME') ?: 'مدیر نذری‌یاب';

if (!is_string($username) || !is_string($password) || $username === '' || $password === '') {
    fwrite(STDERR, "Usage: php scripts/create_admin.php --username=admin --password='strong-password' [--name='Display Name']\n");
    exit(1);
}

try {
    $id = AdminAuthService::create($username, $password, (string) $name);
    echo "Admin created (id={$id}, username={$username}).\n";
    exit(0);
} catch (Throwable $exception) {
    fwrite(STDERR, 'Could not create admin: ' . $exception->getMessage() . "\n");
    exit(1);
}

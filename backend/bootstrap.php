<?php

declare(strict_types=1);

use NazriYab\Core\Config;
use NazriYab\Core\Db;
use NazriYab\Core\Env;
use NazriYab\Core\Log;

define('NAZRIYAB_BACKEND', __DIR__);

require __DIR__ . '/src/autoload.php';

if (is_file(__DIR__ . '/vendor/autoload.php')) {
    require __DIR__ . '/vendor/autoload.php';
}

Env::load(dirname(__DIR__) . '/.env');
Env::load(__DIR__ . '/.env');

date_default_timezone_set((string) Env::get('APP_TIMEZONE', 'Asia/Tehran'));

Config::init([
    'env'         => (string) Env::get('APP_ENV', 'production'),
    'debug'       => filter_var(Env::get('APP_DEBUG', 'false'), FILTER_VALIDATE_BOOL),
    'url'         => rtrim((string) Env::get('APP_URL', 'http://localhost:8080'), '/'),
    'name'        => (string) Env::get('APP_NAME', 'نذری‌یاب'),
    'timezone'    => (string) Env::get('APP_TIMEZONE', 'Asia/Tehran'),
    'app_key'     => (string) Env::get('APP_KEY', ''),
    'cors'        => array_values(array_filter(array_map('trim', explode(',', (string) Env::get('CORS_ALLOWED_ORIGINS', ''))))),
    'upload_max_mb' => (int) Env::get('UPLOAD_MAX_MB', '5'),
    'upload_dir'  => (string) Env::get('UPLOAD_DIR', 'storage/uploads'),
    'map_tiles'   => [
        'provider' => (string) Env::get('MAP_TILE_PROVIDER', 'carto'),
        'cache_version' => (string) Env::get('MAP_TILE_CACHE_VERSION', '2'),
        'mapir_key'=> (string) Env::get('MAPIR_API_KEY', ''),
        'light' => (string) Env::get('MAP_TILE_UPSTREAM_LIGHT', 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'),
        'dark'  => (string) Env::get('MAP_TILE_UPSTREAM_DARK', 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'),
    ],
    'myket'       => [
        'enabled'      => filter_var(Env::get('MYKET_ENABLED', 'false'), FILTER_VALIDATE_BOOL),
        'package_name' => (string) Env::get('MYKET_PACKAGE_NAME', ''),
        'public_key'   => (string) Env::get('MYKET_PUBLIC_KEY', ''),
    ],
    'bazaar'      => [
        'enabled'       => filter_var(Env::get('BAZAAR_ENABLED', 'false'), FILTER_VALIDATE_BOOL),
        'package_name'  => (string) Env::get('BAZAAR_PACKAGE_NAME', ''),
        'client_id'     => (string) Env::get('BAZAAR_CLIENT_ID', ''),
        'client_secret' => (string) Env::get('BAZAAR_CLIENT_SECRET', ''),
        'refresh_token' => (string) Env::get('BAZAAR_REFRESH_TOKEN', ''),
        'api_base'      => (string) Env::get('BAZAAR_API_BASE', 'https://pardakht.cafebazaar.ir'),
    ],
]);

Log::init(__DIR__ . '/storage/logs');

Db::init([
    'host'     => (string) Env::get('DB_HOST', 'mysql'),
    'port'     => (int) Env::get('DB_PORT', '3306'),
    'database' => (string) Env::get('DB_DATABASE', 'nazriyab'),
    'username' => (string) Env::get('DB_USERNAME', 'nazriyab'),
    'password' => (string) Env::get('DB_PASSWORD', ''),
]);

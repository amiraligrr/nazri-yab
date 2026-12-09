<?php

declare(strict_types=1);

use NazriYab\Core\Db;
use NazriYab\Core\Env;
use NazriYab\Services\AdminAuthService;
use NazriYab\Services\Migrator;

require __DIR__ . '/../bootstrap.php';

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');

$setupToken = (string) Env::get('SETUP_TOKEN', '');
$provided = (string) ($_POST['token'] ?? '');
$output = [];
$error = null;
$done = false;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if ($setupToken === '' || !hash_equals($setupToken, $provided)) {
        $error = 'توکن راه‌اندازی نادرست است.';
    } else {
        try {
            $candidates = [
                dirname(__DIR__, 2) . '/database/migrations',
                dirname(__DIR__) . '/database/migrations',
            ];
            $migrationDir = null;
            foreach ($candidates as $candidate) {
                if (is_dir($candidate)) {
                    $migrationDir = $candidate;
                    break;
                }
            }
            if ($migrationDir === null) {
                throw new RuntimeException('پوشه migration پیدا نشد.');
            }

            $migrations = Migrator::run($migrationDir);
            $output[] = 'PHP: ' . PHP_VERSION;
            try {
                $output[] = 'Database: ' . (string) Db::value('SELECT VERSION()');
            } catch (Throwable) {
                // ignore version reporting failure
            }
            $output[] = 'Migration applied: ' . (count($migrations['applied']) ? implode(', ', $migrations['applied']) : 'none');
            $output[] = 'Skipped: ' . (count($migrations['skipped']) ? implode(', ', $migrations['skipped']) : 'none');

            $username = (string) Env::get('ADMIN_USERNAME', '');
            $password = (string) Env::get('ADMIN_PASSWORD', '');
            if ($username !== '' && $password !== '') {
                $exists = Db::value('SELECT id FROM admin_users WHERE username = ?', [strtolower($username)]);
                if ($exists === null) {
                    AdminAuthService::create($username, $password, (string) Env::get('ADMIN_NAME', 'مدیر نذری‌یاب'));
                    $output[] = 'Admin account created.';
                } else {
                    $output[] = 'Admin account already exists.';
                }
            }

            $done = true;
        } catch (Throwable $exception) {
            $error = $exception->getMessage();
        }
    }
}
?>
<!doctype html>
<html lang="fa" dir="rtl">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>راه‌اندازی نذری‌یاب</title>
    <style>
        body{font-family:system-ui,sans-serif;background:#faf6ee;color:#18211e;margin:0;min-height:100vh;display:grid;place-items:center;padding:24px}
        .card{max-width:560px;width:100%;background:#fff;border:1px solid #e7e0d3;border-radius:24px;padding:28px;box-shadow:0 20px 60px -30px rgba(0,0,0,.25)}
        h1{font-size:20px;margin:0 0 8px}
        p{font-size:13px;line-height:1.9;color:#707068}
        input{width:100%;box-sizing:border-box;padding:12px;border:1px solid #e7e0d3;border-radius:14px;font:inherit;margin:12px 0}
        button{width:100%;padding:12px;border:0;border-radius:14px;background:#115e59;color:#fff;font:inherit;font-weight:700;cursor:pointer}
        pre{background:#f4efe5;border-radius:14px;padding:14px;font-size:11px;white-space:pre-wrap;line-height:1.9}
        .ok{background:#e8f6ef;color:#0f5132;border-radius:14px;padding:12px;font-size:12px;line-height:1.9}
        .err{background:#fdecea;color:#842029;border-radius:14px;padding:12px;font-size:12px;line-height:1.9}
        .warn{background:#fff7e6;color:#8a5a00;border-radius:14px;padding:12px;font-size:12px;line-height:1.9;margin-top:14px}
        a{color:#115e59}
    </style>
</head>
<body>
<div class="card">
    <h1>راه‌اندازی نذری‌یاب</h1>
    <p>این صفحه فقط برای اجرای Migration و ساخت مدیر اولیه است. پس از موفقیت، فایل <code>setup.php</code> را حذف کنید.</p>

    <?php if ($done): ?>
        <div class="ok">راه‌اندازی با موفقیت انجام شد.</div>
        <pre><?= htmlspecialchars(implode("\n", $output), ENT_QUOTES, 'UTF-8') ?></pre>
        <div class="warn">همین حالا فایل setup.php را از سرور حذف کنید و توکن راه‌اندازی را از .env بردارید.</div>
        <p><a href="/">بازگشت به سایت</a></p>
    <?php else: ?>
        <?php if ($error !== null): ?>
            <div class="err"><?= htmlspecialchars($error, ENT_QUOTES, 'UTF-8') ?></div>
        <?php endif; ?>
        <?php if ($setupToken === ''): ?>
            <div class="err">SETUP_TOKEN در .env تنظیم نشده است؛ راه‌اندازی غیرفعال است.</div>
        <?php else: ?>
            <form method="post" autocomplete="off">
                <label for="token">توکن راه‌اندازی</label>
                <input id="token" name="token" type="password" required>
                <button type="submit">اجرای Migration و ساخت مدیر</button>
            </form>
        <?php endif; ?>
    <?php endif; ?>
</div>
</body>
</html>

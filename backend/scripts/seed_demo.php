<?php

declare(strict_types=1);

use NazriYab\Core\Config;
use NazriYab\Core\Db;
use NazriYab\Services\SettingService;
use NazriYab\Support\Ids;

require __DIR__ . '/../bootstrap.php';

if (Config::get('env') === 'production') {
    fwrite(STDERR, "Refusing to seed demo data in production.\n");
    exit(1);
}

if (!filter_var(getenv('SEED_DEMO') ?: 'false', FILTER_VALIDATE_BOOL)) {
    fwrite(STDERR, "SEED_DEMO is not enabled. Set SEED_DEMO=true in .env for development.\n");
    exit(1);
}

$termsVersion = SettingService::currentLegalVersion('terms') ?? '1.0';
$privacyVersion = SettingService::currentLegalVersion('privacy') ?? '1.0';
$city = Db::one('SELECT id, province_id FROM cities WHERE name = ? LIMIT 1', ['تهران']);
if ($city === null) {
    fwrite(STDERR, "Seed requires the reference cities to exist. Run migrations first.\n");
    exit(1);
}

$users = [
    ['امیرعلی', 'رستمی', '09120000001', 31],
    ['زهرا', 'محمدی', '09120000002', 27],
];

$userIds = [];
foreach ($users as [$firstName, $lastName, $phone, $age]) {
    $existing = Db::one('SELECT id FROM users WHERE phone = ?', [$phone]);
    if ($existing !== null) {
        $userIds[] = (int) $existing['id'];
        continue;
    }

    $userIds[] = Db::insert(
        'INSERT INTO users
            (first_name, last_name, age, phone, province_id, city_id, phone_verified,
             terms_version, privacy_version, terms_accepted_at, privacy_accepted_at,
             last_active_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, NOW(), NOW(), NOW(), NOW(), NOW())',
        [$firstName, $lastName, $age, $phone, $city['province_id'], $city['id'], $termsVersion, $privacyVersion]
    );
}

$reports = [
    ['نذری حضرت ابوالفضل', 'عدس‌پلو با ماست و سالاد', 'hot_meal', 'nazri', 35.7021, 51.4120, 'خیابان انقلاب، کوچه شهید نظری، پلاک ۱۲', 'approved'],
    ['موکب امام رضا (ع)', 'حلیم و نان تازه', 'breakfast', 'mokeb', 35.7219, 51.4011, 'میدان ولیعصر، ابتدای خیابان کریم‌خان', 'approved'],
    ['ایستگاه صلواتی عصرانه', 'چای و خرما و شیرینی', 'drink', 'salavati', 35.6892, 51.3890, 'خیابان ۱۵ خرداد، نزدیک بازار', 'approved'],
    ['نذری فاطمیه', 'قیمه نثار و برنج', 'hot_meal', 'nazri', 35.7450, 51.3750, 'بلوار فردوس غرب، خیابان پروانه', 'approved'],
    ['پذیرایی شیرینی', 'حلوا و شله‌زرد', 'dessert', 'other', 35.7650, 51.4100, 'سعادت‌آباد، بلوار دریا، پارک', 'approved'],
    ['نذری در انتظار بررسی', 'آش رشته', 'hot_meal', 'nazri', 35.6600, 51.3900, 'خیابان آزادی، نزدیک ایستگاه مترو', 'pending'],
];

$created = 0;
foreach ($reports as [$title, $menu, $food, $type, $lat, $lng, $address, $status]) {
    $exists = Db::value('SELECT 1 FROM reports WHERE title = ? AND city_id = ? LIMIT 1', [$title, $city['id']]);
    if ($exists !== null) {
        continue;
    }

    $publicId = Ids::publicId();
    while (Db::value('SELECT 1 FROM reports WHERE public_id = ?', [$publicId]) !== null) {
        $publicId = Ids::publicId();
    }

    $isPending = $status === 'pending';
    $userId = $userIds[$created % count($userIds)];

    Db::insert(
        'INSERT INTO reports
            (public_id, user_id, report_type, ownership, title, menu, food_category, description,
             province_id, city_id, address, latitude, longitude, starts_at, ends_at,
             status, moderation_status, moderation_summary, approved_at, reviewed_at, created_at, updated_at)
         VALUES (?, ?, ?, "not_own", ?, ?, ?, ?, ?, ?, ?, ?, ?, DATE_SUB(NOW(), INTERVAL 1 HOUR),
                 DATE_ADD(NOW(), INTERVAL 7 HOUR), ?, ?, ?, ?, ?, NOW(), NOW())',
        [
            $publicId,
            $userId,
            $type,
            $title,
            $menu,
            $food,
            'داده نمایشی محیط توسعه — قبل از انتشار حذف می‌شود.',
            $city['province_id'],
            $city['id'],
            $address,
            $lat,
            $lng,
            $status,
            $isPending ? 'flagged' : 'clean',
            $isPending ? 'بررسی خودکار: review' : null,
            $isPending ? null : date('Y-m-d H:i:s'),
            $isPending ? null : date('Y-m-d H:i:s'),
        ]
    );
    $created++;
}

echo "Demo seed completed. Users: " . count($userIds) . ", new reports: {$created}.\n";

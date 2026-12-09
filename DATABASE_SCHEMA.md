# ساختار دیتابیس

موتور: MySQL 8 / MariaDB 10.3+ (تست‌شده روی MariaDB 10.3.39)  
Charset: `utf8mb4_unicode_ci`  
زمان: `Asia/Tehran` (اتصال PDO با `time_zone='+03:30'`)

## جداول

### هویت و دسترسی

| جدول | نکات |
|---|---|
| `users` | شماره موبایل یکتا، `phone_verified=0`، نسخه پذیرش قوانین، soft delete |
| `user_sessions` | `token_hash` (HMAC-SHA256)، انقضای لغزان + مطلق، `revoked_at` |
| `admin_users` | جدا از کاربران، Argon2id، نقش `super_admin` |
| `admin_sessions` | نشست کوتاه‌مدت (۱ ساعت بی‌کاری / ۱۲ ساعت مطلق) |

### جغرافیا و گزارش‌ها

| جدول | نکات |
|---|---|
| `provinces` / `cities` | مرجع، مختصات اختیاری، فعال/غیرفعال |
| `reports` | `public_id` یکتا ۱۲ کاراکتری، وضعیت، مختصات، بازه فعالیت، شمارنده بازدید، soft delete |
| `report_images` | مسیر فایل خارج از Web Root، MIME، ابعاد |
| `report_status_history` | هر تغییر وضعیت با actor و دلیل |
| `report_closure_requests` | صف پایان فعالیت + Unique برای درخواست Pending هر کاربر |

ایندکس‌های اصلی گزارش: `(status, starts_at, ends_at)`, `(status, latitude, longitude)`, `(city_id, status)`, `(user_id, created_at)`, `(status, ends_at)`.

جستجوی مکانی: Bounding-Box + Haversine در SQL؛ بدون وابستگی به Spatial Index.

### حمایت مالی (دو فروشگاه)

| جدول | نکات |
|---|---|
| `donation_products` | `store ENUM(myket,bazaar)` + Unique `(store, product_id)` |
| `donations` | `provider` = فروشگاه، `purchase_token_hash` یکتا، `status`, `verification_method`, رضایت نمایش نام/مبلغ |
| `donation_events` | رویدادهای تأیید/خطا |
| `supporters` | مجموع تجمیعی هر کاربر، نمایش عمومی فقط با رضایت |

### محتوا، تبلیغات، پشتیبانی

- `advertisements`, `ad_events` (نمایش/کلیک، dedupe روزانه)
- `support_messages` (مهمان یا کاربر، پاسخ مدیر)
- `moderation_rules` (word/phrase/regex/allow)
- `moderation_logs` (نتیجه بررسی، بدون افشای عمومی)
- `legal_documents` (نسخه‌بندی قوانین)
- `app_settings` (کلید/مقدار + Public flag)
- `admin_audit_logs`, `system_logs`
- `rate_limits`, `idempotency_keys`
- `schema_migrations`

## Migrationها

| فایل | محتوا |
|---|---|
| `001_initial_schema.sql` | کل اسکیمای اولیه |
| `002_seed_reference.sql` | ۳۱ استان، شهرها، تنظیمات، قوانین، قواعد فیلترینگ |
| `003_store_separation.sql` | جداسازی کاتالوگ/تأیید مایکت و بازار |
| `004_bazaar_download_setting.sql` | لینک دانلود بازار |

اجرا:

```bash
php backend/scripts/migrate.php
```

Migrationها idempotent هستند (بر اساس `schema_migrations` و checksum). تغییر فایل اجراشده فقط Warning می‌دهد و دوباره اجرا نمی‌شود.

## Backup

- Dump روزانه `mysqldump --single-transaction`
- کپی `backend/storage/uploads`
- نگهداری حداقل ۷ نسخه
- تست بازیابی دوره‌ای

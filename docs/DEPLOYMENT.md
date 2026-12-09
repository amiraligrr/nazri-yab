# راهنمای استقرار (cPanel / FTP)

این پروژه در حال حاضر روی دامنه **nazriyab.amiraligrr.ir** مستقر است. این سند فرآیند تکرارپذیر است و هیچ رمزی در آن نیست.

## 1. پیش‌نیازها

- FTP/FTPS با دسترسی نوشتن به Document Root دامنه
- PHP 8.2+ با افزونه‌های `pdo_mysql`, `gd`, `mbstring`, `fileinfo`, `openssl`, `curl`
- MySQL/MariaDB با کاربر و دیتابیس آماده
- Apache با `mod_rewrite` و `AllowOverride All`
- HTTPS فعال

## 2. ساخت Frontend

```bash
cd frontend
NEXT_PUBLIC_API_BASE_URL='https://YOUR-DOMAIN/api/v1' \
NEXT_PUBLIC_SITE_URL='https://YOUR-DOMAIN' \
NEXT_PUBLIC_MAP_TILE_LIGHT='https://YOUR-DOMAIN/api/v1/tiles/light/{z}/{x}/{y}' \
NEXT_PUBLIC_MAP_TILE_DARK='https://YOUR-DOMAIN/api/v1/tiles/dark/{z}/{x}/{y}' \
npm run build
```

خروجی در `frontend/out` است. هیچ Server Runtime لازم نیست.

## 3. چیدمان روی سرور

```
/                         فایل‌های out/ (HTML، JS، فونت)
/.htaccess                deploy/root.htaccess
/api/index.php            Front controller
/api/.htaccess            Rewrite
/setup.php                موقت؛ بعد از Migration حذف شود
/_backend/                کد PHP، .env، storage (با .htaccess مسدود)
/_backend/database/migrations/
```

## 4. آپلود

```bash
FTP_HOST=... FTP_USER=... FTP_PASS=... \
DEPLOY_ENV_FILE=/path/to/production.env \
python3 scripts/deploy_ftp.py
```

- `--backend-only` / `--frontend-only` برای آپلود مرحله‌ای.
- `--with-setup` فقط در نصب اولیه.
- اسکریپت هیچ رمزی را ذخیره نمی‌کند و از Environment می‌خواند.

## 5. فایل `.env` تولید

```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://YOUR-DOMAIN
APP_TIMEZONE=Asia/Tehran
APP_KEY=<64-char-hex>

DB_HOST=localhost
DB_DATABASE=...
DB_USERNAME=...
DB_PASSWORD=...

CORS_ALLOWED_ORIGINS=https://YOUR-DOMAIN
UPLOAD_DIR=storage/uploads

MYKET_ENABLED=false
MYKET_PACKAGE_NAME=ir.nazriyab.app
MYKET_PUBLIC_KEY=

BAZAAR_ENABLED=false
BAZAAR_PACKAGE_NAME=ir.nazriyab.bazaar
BAZAAR_CLIENT_ID=
BAZAAR_CLIENT_SECRET=
BAZAAR_REFRESH_TOKEN=

SETUP_TOKEN=<random>    # فقط زمان نصب
ADMIN_USERNAME=...
ADMIN_PASSWORD=...      # فقط زمان نصب
```

## 6. نصب اولیه

1. `setup.php` و `.env` موقت را آپلود کنید.
2. با توکن، Endpoint را صدا بزنید:

```bash
curl -X POST -d 'token=SETUP_TOKEN' https://YOUR-DOMAIN/setup.php
```

3. خروجی باید `راه‌اندازی با موفقیت` و لیست Migrationها و ساخت مدیر را نشان دهد.
4. **فوراً** `setup.php` را حذف کنید و `SETUP_TOKEN`/`ADMIN_PASSWORD` را از `.env` بردارید و دوباره آپلود کنید.

## 7. بررسی پس از استقرار

```bash
curl https://YOUR-DOMAIN/api/v1/health
curl https://YOUR-DOMAIN/api/v1/provinces
curl -X POST -H 'Content-Type: application/json' \
  -d '{"username":"...","password":"..."}' \
  https://YOUR-DOMAIN/api/v1/admin/auth/login
```

- لندینگ: `/`
- ثبت‌نام/معرفی: `/onboarding/`
- پنل: `/admin/login`
- Dashboard: `/admin`

## 8. Cron

Cron روزانه (یا هر ۵ دقیقه) روی هاست:

```cron
*/5 * * * * /usr/local/bin/php /home/ACCOUNT/_backend/scripts/cron.php >> /home/ACCOUNT/_backend/storage/logs/cron.log 2>&1
```

کارها: انقضای گزارش‌ها، پاکسازی Rate Limit/Idempotency/نشست‌ها و ثبت `cron_last_run`.

## 9. نقشه

تایل‌ها از طریق `/api/v1/tiles/{light|dark}/z/x/y` با کش دیسک در `_backend/storage/tiles` سرو می‌شوند. اگر شبکه سرور به CARTO/OSM دسترسی نداشت، `MAP_TILE_UPSTREAM_*` را به یک سرویس در دسترس تغییر دهید. Frontend باید به همین پروکسی اشاره کند، نه مستقیم به سرویس خارجی.

## 10. پرداخت

- `MYKET_ENABLED=true` + `MYKET_PUBLIC_KEY` و محصولات Store=`myket`.
- تایل نقشه به‌صورت پیش‌فرض از پروکسی CARTO استفاده می‌کند. برای Map.ir، `MAP_TILE_PROVIDER=mapir` و `MAPIR_API_KEY` را در `.env` سرور تنظیم کنید (کلید نباید در Frontend باشد).
- `BAZAAR_ENABLED=true` + credentialهای OAuth و محصولات Store=`bazaar`.
- فعال‌سازی فقط پس از تست واقعی با خرید Sandbox/واقعی انجام شود.
- تا فعال‌سازی، UI به‌صورت شفاف «پرداخت فعال نیست» نشان می‌دهد و API خطای 503 می‌دهد.

## 11. Backup و Rollback

- قبل از هر Deploy: `mysqldump` + کپی `_backend/storage/uploads`.
- Rollback کد: نسخه قبلی `out/` و `_backend/` را بازگردانید.
- Migrationها به‌صورت Forward-only هستند؛ برای Rollback دیتابیس از Dump استفاده کنید.

## 12. چک‌لیست امنیتی

- [ ] `setup.php` حذف شده
- [ ] `SETUP_TOKEN` حذف شده
- [ ] `.env` خارج از دسترس وب است
- [ ] `APP_DEBUG=false`
- [ ] رمز اولیه ادمین تغییر کرده
- [ ] HTTPS اجباری است
- [ ] Backup زمان‌بندی شده
- [ ] FTP/DB credentialها پس از تحویل Rotate شده‌اند

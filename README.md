# نذری‌یاب (NazriYab)

> **نذری نزدیک تو، با کمک مردم**

نذری‌یاب یک پلتفرم کامل و در حال بهره‌برداری برای پیدا کردن محل‌های توزیع نذری، موکب‌ها و ایستگاه‌های صلواتی است. شامل REST API، وب‌اپ کاربران، لندینگ رسمی، پنل مدیریت و اپلیکیشن اندروید در دو نسخه جداگانه مایکت و بازار.

**نسخه آنلاین:** <https://nazriyab.amiraligrr.ir>  
**پنل مدیریت:** <https://nazriyab.amiraligrr.ir/admin/login>

---

## وضعیت فعلی

- ✅ بک‌اند PHP 8.2+ بدون فریم‌ورک سنگین، سازگار با هاست اشتراکی (PHP 8.5 / MariaDB 10.3 آزمایش و مستقر شده)
- ✅ دیتابیس کامل با Migration، Seed استان/شهر، قوانین و قواعد فیلترینگ
- ✅ ثبت‌نام بدون رمز/OTP، نشست توکنی هش‌شده، محدودیت نرخ، Audit Log
- ✅ گزارش‌ها، نقشه، بررسی مدیر، گزارش پایان فعالیت، فیلترینگ فارسی
- ✅ حمایت مالی با **کاتالوگ و تأیید جداگانه مایکت و بازار**
- ✅ وب‌اپ + لندینگ + پنل مدیریت (Next.js static export)
- ✅ معماری دو Flavor اندروید (`myket` / `bazaar`) با پرداخت درون‌برنامه‌ای مستقل
- ⏳ کلیدها و اطلاعات واقعی پرداخت مایکت/بازار برای فعال‌سازی نهایی لازم است (پرداخت‌ها تا آن زمان بسته‌اند)

---

## معماری

```
nazriyab/
├── backend/              PHP API (PSR-4، بدون وابستگی Runtime اجباری)
│   ├── public/           Front controller و setup موقت
│   ├── src/Core/         Router، Request/Response، DB، Validator، Rate limit، Log
│   ├── src/Controllers/  API کاربران + API جداگانه مدیر
│   ├── src/Services/     Auth، Reports، Moderation، Donation، Bazaar/Myket، Migrator
│   ├── routes/api.php    تعریف تمام Endpointها
│   └── scripts/          migrate، cron، create_admin، seed_demo
├── database/migrations/  اسکیمای MySQL/MariaDB و داده‌های مرجع
├── frontend/             Next.js 15 (App Router) + TypeScript + Tailwind
│   ├── app/app/          وب‌اپ کاربران
│   ├── app/admin/        پنل مدیریت
│   └── app/onboarding/   معرفی + ثبت‌نام تمام‌صفحه
├── android/              Kotlin + Jetpack Compose + دو Flavor فروشگاه
├── deploy/               Front controller مخصوص هاست اشتراکی
├── docker/               PHP/Apache dev image + پایه
├── scripts/              deploy_ftp.py
└── docs/                 مستندات فنی
```

**مسیرهای اصلی API:** `/api/v1`  
**پیشوند احراز هویت:** `Authorization: Bearer <token>`  
**توکن کاربران:** `nz_...` · **توکن مدیر:** `adm_...`

---

## اجرای محلی با Docker

پیش‌نیاز: Docker + Docker Compose.

```bash
cp .env.example .env
# APP_KEY را بسازید (۳۲ بایت hex):
openssl rand -hex 32   # مقدار را در APP_KEY بگذارید

# تصویر پایه PHP (یک بار)
docker build -f docker/php/Dockerfile.base -t nazriyab/php-base:8.2 .

docker compose up -d --build
docker compose exec backend php scripts/migrate.php
docker compose exec backend php scripts/create_admin.php \
  --username=admin --password='یک-رمز-قوی'
docker compose exec backend php scripts/seed_demo.php   # فقط توسعه
```

| سرویس | آدرس |
|---|---|
| API | http://localhost:8090/api/v1 |
| وب‌اپ و لندینگ | http://localhost:3000 |
| phpMyAdmin (profile tools) | http://localhost:8091 |

> در شبکه‌هایی که DNS داخل Docker محدود است، اسکریپت `docker/php/base-install.sh` را طبق توضیح فایل اجرا کنید. نسخه Production روی هاست cPanel مستقر است و به Docker نیاز ندارد.

### متغیرهای مهم

- `APP_KEY` (اجباری، تصادفی)
- `DB_*`
- `CORS_ALLOWED_ORIGINS`
- `MYKET_ENABLED`, `MYKET_PACKAGE_NAME`, `MYKET_PUBLIC_KEY`
- `BAZAAR_ENABLED`, `BAZAAR_PACKAGE_NAME`, `BAZAAR_CLIENT_ID`, `BAZAAR_CLIENT_SECRET`, `BAZAAR_REFRESH_TOKEN`
- `SETUP_TOKEN` فقط هنگام نصب اولیه، سپس حذف شود

هیچ کلید یا رمزی در ریپو قرار نمی‌گیرد. `.env` و `.env.production.local` در `.gitignore` هستند.

---

## اجرای محلی Frontend (بدون Docker)

```bash
cd frontend
npm install
npm run dev        # http://localhost:3000
npm run build      # خروجی static در out/
npm run lint
```

`frontend/.env.local` (خارج از گیت):

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8090/api/v1
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_MAP_TILE_LIGHT=http://localhost:8090/api/v1/tiles/light/{z}/{x}/{y}
NEXT_PUBLIC_MAP_TILE_DARK=http://localhost:8090/api/v1/tiles/dark/{z}/{x}/{y}
```

برای Production همین متغیرها روی دامنه تنظیم و Build می‌شوند.

---

## اندروید (دو فروشگاه مستقل)

| Flavor | Application ID | پرداخت |
|---|---|---|
| `myket` | `ir.nazriyab.app` | Myket IAB + تأیید RSA سمت سرور |
| `bazaar` | `ir.nazriyab.bazaar` | Poolakey + تأیید OAuth/API بازار سمت سرور |

```bash
cd android
./gradlew :app:assembleMyketDebug
./gradlew :app:assembleBazaarDebug
```

کلید عمومی مایکت:

```bash
MYKET_PUBLIC_KEY='base64...' ./gradlew :app:assembleMyketRelease
```

نسخه Release نیاز به Keystore خودتان دارد؛ هیچ Keystore در ریپو نیست. `versionCode`/`versionName` و امضا باید قبل از انتشار در Google Play/Myket/Bazaar تنظیم شوند.

---

## تست و کیفیت

```bash
# بک‌اند
docker compose exec backend php scripts/migrate.php
docker compose exec backend php -l ...
docker compose exec backend ./vendor/bin/phpunit   # اگر composer نصب شده باشد

# فرانت
cd frontend && npm run lint && npm run build

# اندروید
cd android && ./gradlew :app:assembleMyketDebug :app:assembleBazaarDebug
```

اسکریپت‌های بررسی امنیتی و Smoke Test در `tests/` و `docs/DEPLOYMENT.md` آمده‌اند.

---

## امنیت

- توکن نشست خام هرگز در دیتابیس ذخیره نمی‌شود؛ فقط HMAC-SHA256.
- Queryهای دیتابیس با PDO Prepared Statement.
- فیلترینگ محتوا سمت سرور با نرمال‌سازی فارسی (عربی/فارسی، نیم‌فاصله، تکرار حروف).
- آپلود تصویر: بررسی MIME واقعی، محدودیت حجم، Re-encode و ذخیره خارج از Web Root.
- پرداخت مایکت: بررسی امضای RSA. پرداخت بازار: API رسمی `pardakht.cafebazaar.ir` با OAuth.
- مسیرهای مدیر جدا، نشست کوتاه‌تر، Rate Limit و Audit Log.
- هدرهای امنیتی، CORS محدود، پنهان‌سازی `.env` و `_backend` در Apache.

جزئیات امنیت: [SECURITY.md](SECURITY.md)

راهنمای پرداخت و تست خرید: [docs/PAYMENTS.md](docs/PAYMENTS.md)

اسکرین‌شات‌های فروشگاه مایکت: [screenshots/README.md](screenshots/README.md)

---

## استقرار

فرآیند کامل روی هاست cPanel/FTP در [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) و فهرست اطلاعات موردنیاز در [DEPLOYMENT_REQUIREMENTS.md](DEPLOYMENT_REQUIREMENTS.md) است.

خلاصه:

```bash
# ساخت نسخه Production
cd frontend
NEXT_PUBLIC_API_BASE_URL=https://YOUR-DOMAIN/api/v1 \
NEXT_PUBLIC_SITE_URL=https://YOUR-DOMAIN \
NEXT_PUBLIC_MAP_TILE_LIGHT='https://YOUR-DOMAIN/api/v1/tiles/light/{z}/{x}/{y}' \
NEXT_PUBLIC_MAP_TILE_DARK='https://YOUR-DOMAIN/api/v1/tiles/dark/{z}/{x}/{y}' \
npm run build

# آپلود
FTP_HOST=... FTP_USER=... FTP_PASS=... DEPLOY_ENV_FILE=/path/to/prod.env \
python3 scripts/deploy_ftp.py
```

---

## امضای سازنده

made by [Amiraligrr](https://github.com/amiraligrr) for everyone, everywhere  
founder@yourlifeos.ir

این امضا در فوتر همه صفحات وب، سایدبار پنل مدیریت و صفحه «حساب من» اپ اندروید نمایش داده می‌شود.

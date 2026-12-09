# وضعیت پروژه

آخرین به‌روزرسانی: 2026-12-09

## کامل‌شده و قابل استفاده

### بک‌اند
- [x] اسکیمای کامل + Migration runner + Seed مرجع
- [x] Router، Request/Response یکنواخت، Error handling، Log
- [x] ثبت‌نام بدون رمز/OTP + نشست توکنی هش‌شده + ابطال نشست
- [x] پروفایل، سشن‌ها، خروجی‌های CSV
- [x] گزارش‌ها: ایجاد/ویرایش/تصویر/تاریخچه/گزارش پایان فعالیت
- [x] نقشه عمومی فقط تأییدشده‌های فعال + فاصله/فیلتر/صفحه‌بندی
- [x] پنل API: گزارش‌ها، کاربران، مالی، تبلیغات، فیلترینگ، تنظیمات، Audit، سیستم
- [x] فیلترینگ فارسی (نرمال‌سازی، تکرار حروف، allow list) + قواعد قابل مدیریت
- [x] پرداخت مایکت (RSA) فعال + ۵ محصول ثبت‌شده؛ منتظر تست خرید واقعی
- [x] پرداخت بازار (OAuth + API رسمی) کدنویسی‌شده؛ منتظر credential و محصولات
- [x] تبلیغات با رویداد نمایش/کلیک و آمار
- [x] Rate limit، Idempotency، Audit Log، System Log
- [x] پروکسی و کش تایل نقشه (رفع مسدودی CARTO/OSM در ایران)

### Frontend
- [x] Design System اختصاصی (RTL، Dark/Light، Vazirmatn)
- [x] لندینگ کامل با آمار واقعی، نقشه، حمایت، FAQ، SEO/Schema
- [x] معرفی سه‌اسلایدی + ثبت‌نام تمام‌صفحه چهارمرحله‌ای
- [x] وب‌اپ: فید، نقشه، جزئیات، ثبت گزارش، حساب، گزارش‌های من، حمایت، قوانین
- [x] پنل مدیریت کامل (داشبورد، نمودارها، جداول، CRUD، تنظیمات، آمار)
- [x] انتخاب فروشگاه جدا برای محصولات/حمایت‌ها
- [x] امضای ثابت سازنده در فوتر/سایدبار

### استقرار
- [x] Deploy روی `nazriyab.amiraligrr.ir` (Apache/PHP 8.5/MariaDB 10.3)
- [x] Migration 001–004 اجرا شده
- [x] مدیر اولیه ساخته شده
- [x] `setup.php` حذف شده و tokenهای نصب پاک شده‌اند
- [x] پروکسی نقشه فعال (تست 200)

### اندروید
- [x] پروژه Compose + دو Flavor مستقل `myket` / `bazaar`
- [x] Intro سه‌اسلایدی + ثبت‌نام تمام‌صفحه
- [x] Home، Map (osmdroid با تایل پروکسی)، Detail، Submit، Support، Account
- [x] Session Keystore (AES-GCM)
- [x] اتصال به API Production
- [x] Build موفق هر دو Flavor (APK دیباگ تولید شد)
- [ ] تست خرید واقعی Sandbox مایکت/بازار (نیازمند کلیدها و انتشار در استور)

## در حال انجام

- [x] Build اندروید و تولید APK دو Flavor
- [ ] تست End-to-End خرید واقعی مایکت
- [ ] فعال‌سازی و تست بازار پس از دریافت credential
- [ ] تست‌های خودکار بیشتر برای API (فعلاً Harness واحد + Smoke)

## باقی‌مانده / نیازمند ورودی خارجی

- [x] `MYKET_PUBLIC_KEY` ثبت و محصولات مایکت ساخته شدند
- [ ] تست خرید واقعی مایکت روی دستگاه
- [ ] `BAZAAR_CLIENT_ID/SECRET/REFRESH_TOKEN` (محصولات در پنل ثبت شده‌اند)
- [ ] Keystore امضای نهایی APK
- [ ] آیکون/اسکرین‌شات فروشگاه‌ها
- [ ] Backup زمان‌بندی‌شده روی هاست
- [ ] تغییر رمز اولیه مدیر و Rotate کردن credentialهای FTP/DB
- [ ] بررسی حقوقی متن قوانین/حریم خصوصی توسط مشاور

## تست‌های اجراشده

| تست | نتیجه |
|---|---|
| PHP lint کل بک‌اند | ✅ |
| TypeScript `tsc --noEmit` | ✅ |
| Next.js production build | ✅ |
| Migration روی MariaDB 10.3 | ✅ |
| Health/Provinces/Settings روی Production | ✅ |
| Admin Login روی Production | ✅ |
| Tile proxy روی Production | ✅ (200 image/png) |
| Android Myket build | ✅ BUILD SUCCESSFUL |
| Android Bazaar build | ✅ BUILD SUCCESSFUL |

## مرحله بعد

1. دریافت کلید معتبر Map.ir (کلید فعلی از سوی Map.ir unauthorized است) و سوییچ اختیاری نقشه
2. دریافت کلیدهای مایکت/بازار و فعال‌سازی پرداخت
3. تست خرید واقعی و تأیید ثبت در پنل
4. انتشار نسخه‌ها در فروشگاه‌ها

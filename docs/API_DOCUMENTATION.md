# مستندات API — نسخه ۱

پیشوند: `/api/v1`  
فرمت: JSON UTF-8  
احراز هویت: `Authorization: Bearer <token>`

## قالب پاسخ

موفق:

```json
{ "success": true, "data": { }, "meta": { "pagination": { "page": 1, "per_page": 20, "total": 10, "total_pages": 1 } } }
```

خطا:

```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "…", "fields": { "phone": "…" } } }
```

کدهای رایج: `VALIDATION_ERROR` (422)، `UNAUTHENTICATED` (401)، `FORBIDDEN` (403)، `NOT_FOUND` (404)، `RATE_LIMITED` (429)، `CONTENT_NOT_ALLOWED` (422).

---

## عمومی

| Method | Path | توضیح |
|---|---|---|
| GET | `/health` | سلامت سرویس و دیتابیس |
| GET | `/settings` | برند، فلگ‌ها، نسخه قوانین، مرکز نقشه |
| GET | `/stats` | آمار عمومی واقعی |
| GET | `/provinces` | استان‌های فعال |
| GET | `/cities?province_id=` | شهرها |
| GET | `/legal/{terms\|privacy}` | متن فعال قوانین/حریم خصوصی |
| GET | `/reports` | فهرست نذری‌های فعال (فیلتر/صفحه‌بندی) |
| GET | `/map/reports` | نقاط نقشه (حداکثر ۵۰۰) |
| GET | `/reports/{public_id}` | جزئیات نذری فعال |
| GET | `/reports/{public_id}/images/{id}` | تصویر گزارش |
| GET | `/tiles/{light\|dark}/{z}/{x}/{y}` | پروکسی و کش تایل نقشه |
| GET | `/ads?placement=` | بنرهای فعال |
| POST | `/ads/{id}/impression` · `/click` | ثبت رویداد تبلیغ |
| GET | `/ads/{id}/image` | تصویر بنر |
| GET | `/donation-products?store=myket\|bazaar` | بسته‌های حمایت هر فروشگاه |
| GET | `/supporters` | حامیان عمومی و مجموع |
| POST | `/support/messages` | ارسال پیام پشتیبانی (مهمان هم مجاز) |

### فیلترهای `/reports`

`q`, `city_id`, `province_id`, `report_type`, `food_category`, `lat`, `lng`, `radius_km` (حداکثر ۱۰۰), `page`, `per_page`.

---

## حساب کاربری

| Method | Path | Auth | توضیح |
|---|---|---|---|
| POST | `/auth/register` | — | ثبت‌نام و ایجاد نشست |
| POST | `/auth/logout` | کاربر | ابطال نشست فعلی |
| GET | `/users/me` | کاربر | پروفایل + خلاصه + نشست‌ها |
| PATCH | `/users/me` | کاربر | ویرایش نام/سن/شهر |
| DELETE | `/users/me` | کاربر | غیرفعال‌سازی حساب (`confirmation=DELETE`) |
| GET | `/users/me/sessions` | کاربر | نشست‌های فعال |
| DELETE | `/users/me/sessions/{id}` | کاربر | ابطال نشست |
| GET | `/users/me/reports` | کاربر | گزارش‌های من |
| GET | `/users/me/reports/{id}` | کاربر | جزئیات گزارش خودم |
| GET | `/users/me/donations` | کاربر | حمایت‌های من |
| GET | `/users/me/support-messages` | کاربر | پیام‌های پشتیبانی |

`POST /auth/register`:

```json
{
  "first_name": "امیرعلی",
  "last_name": "رستمی",
  "age": 31,
  "phone": "09120000001",
  "province_id": 1,
  "city_id": 1,
  "terms_accepted": true,
  "privacy_accepted": true,
  "platform": "web",
  "device_label": "Chrome"
}
```

پاسخ شامل `user`, `token`, `expires_at` است. `phone_verified` همیشه `false` می‌ماند.

---

## گزارش‌ها

| Method | Path | Auth | توضیح |
|---|---|---|---|
| POST | `/reports` | کاربر | ثبت گزارش (`Idempotency-Key` توصیه می‌شود) |
| PATCH | `/reports/{id}` | صاحب گزارش | ویرایش در وضعیت pending/needs_revision |
| POST | `/reports/{id}/images` | صاحب گزارش | بارگذاری تصویر (multipart `image`) |
| DELETE | `/reports/{id}/images/{image_id}` | صاحب گزارش | حذف تصویر |
| POST | `/reports/{id}/closure-requests` | کاربر | گزارش پایان فعالیت |

وضعیت‌ها: `pending`, `approved`, `rejected`, `needs_revision`, `expired`.

---

## حمایت مالی (دو فروشگاه مستقل)

| Method | Path | Auth | توضیح |
|---|---|---|---|
| POST | `/donations/verify` | کاربر | تأیید خرید مایکت یا بازار |
| GET | `/donations` | کاربر | تاریخچه |
| GET | `/donations/{public_id}` | کاربر | رسید |

### مایکت

```json
{
  "store": "myket",
  "product_id": "nazriyab_support_10000",
  "purchase_token": "…",
  "original_json": "{…}",
  "signature": "base64…",
  "show_name": true,
  "show_amount": false,
  "display_name": "یک رهگذر"
}
```

سرور امضای RSA-SHA1 را با کلید عمومی مایکت بررسی می‌کند و سپس `productId`, `purchaseState=0`, `packageName` و یکتا بودن توکن را کنترل می‌کند.

### بازار

```json
{
  "store": "bazaar",
  "product_id": "nazriyab_support_10000",
  "purchase_token": "…",
  "show_name": false,
  "show_amount": false
}
```

سرور با OAuth (refresh token) توکن دسترسی می‌گیرد و خرید را از مسیر رسمی زیر تأیید می‌کند:

```
POST https://pardakht.cafebazaar.ir/devapi/v2/api/validate/{package}/inapp/{product}/purchases/{token}?access_token=…
```

هیچ پرداختی بدون Verify معتبر ثبت نمی‌شود. تأیید دستی وجود ندارد.

---

## پنل مدیریت (`/admin/...`)

احراز هویت جدا با `adm_...`.

- `POST /admin/auth/login` · `GET /admin/auth/me` · `POST /admin/auth/logout`
- `GET /admin/dashboard?range=7|30|90`
- `GET /admin/analytics`
- `GET /admin/reports` + فیلتر `status`, `flagged`, `q`, `city_id`, `province_id`, `from`, `to`
- `GET /admin/reports/{id}` · `PATCH` · `POST /approve` · `/reject` · `/needs-revision` · `/close`
- `GET /admin/reports/closure-requests` · `POST .../{id}/approve|reject`
- `GET /admin/reports/map` · `GET /admin/reports/images/{id}`
- `GET /admin/users` · `/{id}` · `PATCH /{id}/status` · `DELETE /{id}/sessions` · `DELETE /{id}`
- `GET /admin/donations?store=&status=` · `/{id}` · `GET /admin/supporters`
- `GET/POST/PATCH/DELETE /admin/ads` (+ `image`, `stats`)
- `GET/POST/PATCH/DELETE /admin/moderation/rules` · `POST /test` · `GET /logs` · `GET /flagged`
- `GET/PATCH /admin/settings` · `GET/PUT /admin/legal/{terms|privacy}`
- `GET/POST/PATCH /admin/geo/provinces|cities`
- `GET/POST/PATCH/DELETE /admin/donation-products` (هر محصول با `store`)
- `GET /admin/support-messages` · `POST /{id}/reply` · `/{id}/close`
- `GET /admin/audit-logs` (+ CSV) · `GET /admin/system/health` · `GET /admin/system/logs`

خروجی CSV: `GET /admin/{users|reports|donations|audit-logs}/export.csv`

---

## محدودیت نرخ

| عملیات | محدودیت |
|---|---|
| ثبت‌نام | ۱۰ / ساعت / IP |
| ثبت گزارش | ۳۰ / ساعت + سقف روزانه تنظیمات |
| تصویر گزارش | ۲۰ / ساعت |
| پایان فعالیت | ۵ / روز |
| verify پرداخت | ۲۰ / ساعت |
| پیام پشتیبانی | ۵ / روز |
| ورود مدیر | ۱۰ / ۱۵ دقیقه |
| تایل نقشه | بدون محدودیت (کش دیسک) |

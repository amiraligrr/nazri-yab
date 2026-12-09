<?php

declare(strict_types=1);

namespace NazriYab\Controllers\Admin;

use NazriYab\Core\Db;
use NazriYab\Core\HttpException;
use NazriYab\Core\Request;
use NazriYab\Core\Response;
use NazriYab\Core\Validator;
use NazriYab\Services\AuditService;
use NazriYab\Services\LegalService;
use NazriYab\Services\SettingService;
use NazriYab\Support\Ids;

final class AdminSettingsController
{
    private const EDITABLE = [
        'brand_name'              => 'text:2:60',
        'brand_tagline'           => 'text:2:120',
        'support_email'           => 'email',
        'myket_download_url'      => 'url_or_empty',
        'bazaar_download_url'     => 'url_or_empty',
        'ads_enabled'             => 'bool',
        'public_stats'            => 'bool',
        'public_donation_sum'     => 'bool',
        'reports_per_day'         => 'int:1:50',
        'report_max_days_ahead'   => 'int:1:90',
        'report_max_duration_days'=> 'int:1:60',
        'moderation_enabled'      => 'bool',
        'map_default_lat'         => 'float:24.5:40.5',
        'map_default_lng'         => 'float:43.5:64.5',
        'map_default_zoom'        => 'int:3:18',
    ];

    public static function show(Request $request): Response
    {
        $rows = Db::all('SELECT setting_key, setting_value, is_public, updated_at FROM app_settings ORDER BY setting_key');

        return Response::ok([
            'settings' => array_map(static fn (array $row): array => [
                'key'        => $row['setting_key'],
                'value'      => $row['setting_value'],
                'is_public'  => (bool) $row['is_public'],
                'updated_at' => $row['updated_at'],
            ], $rows),
        ]);
    }

    public static function update(Request $request): Response
    {
        $payload = $request->input('settings');
        if (!is_array($payload) || $payload === []) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'تنظیماتی برای ذخیره ارسال نشده است.');
        }

        $unknown = array_diff(array_keys($payload), array_keys(self::EDITABLE));
        if ($unknown !== []) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'کلید تنظیمات ناشناخته: ' . implode(', ', $unknown));
        }

        $before = [];
        $after = [];
        foreach ($payload as $key => $value) {
            $before[$key] = SettingService::get($key);
            $normalized = self::normalize($key, $value);
            $after[$key] = $normalized;
            SettingService::set($key, $normalized, (int) $request->admin['id']);
        }

        AuditService::record(
            (int) $request->admin['id'], 'settings.updated', 'settings', null, $before, $after, $request
        );

        return Response::ok(['updated' => array_keys($after)]);
    }

    public static function legal(Request $request): Response
    {
        $type = (string) ($request->params['type'] ?? '');
        if (!in_array($type, ['terms', 'privacy'], true)) {
            throw new HttpException(404, 'LEGAL_NOT_FOUND', 'متن مورد نظر پیدا نشد.');
        }

        return Response::ok(LegalService::active($type));
    }

    public static function updateLegal(Request $request): Response
    {
        $type = (string) ($request->params['type'] ?? '');
        $data = Validator::validate($request->body(), [
            'title'   => 'required|string|min:3|max:150',
            'body_md' => 'required|string|min:100|max:200000',
        ], ['title' => 'عنوان', 'body_md' => 'متن']);

        return Response::ok(LegalService::publish($type, (string) $data['title'], (string) $data['body_md'], (int) $request->admin['id']));
    }

    public static function provinces(Request $request): Response
    {
        $rows = Db::all(
            'SELECT p.id, p.name, p.slug, p.sort_order, p.is_active,
                    (SELECT COUNT(*) FROM cities c WHERE c.province_id = p.id) AS cities_count
             FROM provinces p ORDER BY p.sort_order, p.name'
        );

        return Response::ok($rows);
    }

    public static function storeProvince(Request $request): Response
    {
        $data = Validator::validate($request->body(), [
            'name'       => 'required|string|min:2|max:100',
            'slug'       => 'nullable|string|min:2|max:100|regex:/^[a-z0-9-]+$/',
            'sort_order' => 'nullable|integer|between:0,999',
            'is_active'  => 'nullable|boolean',
        ], ['name' => 'نام', 'slug' => 'شناسه']);

        $id = Db::insert(
            'INSERT INTO provinces (name, slug, sort_order, is_active, created_at, updated_at)
             VALUES (?, ?, ?, ?, NOW(), NOW())',
            [
                $data['name'],
                $data['slug'] ?? 'province-' . strtolower(Ids::publicId(6)),
                $data['sort_order'] ?? 0,
                $data['is_active'] ?? 1,
            ]
        );

        AuditService::record((int) $request->admin['id'], 'province.created', 'province', (string) $id, null, $data, $request);

        return Response::ok(Db::one('SELECT * FROM provinces WHERE id = ?', [$id]), null, 201);
    }

    public static function updateProvince(Request $request): Response
    {
        $id = (int) ($request->params['id'] ?? 0);
        $province = Db::one('SELECT * FROM provinces WHERE id = ?', [$id]);
        if ($province === null) {
            throw new HttpException(404, 'PROVINCE_NOT_FOUND', 'استان پیدا نشد.');
        }

        $data = Validator::validate($request->body(), [
            'name'       => 'sometimes|string|min:2|max:100',
            'slug'       => 'sometimes|string|min:2|max:100|regex:/^[a-z0-9-]+$/',
            'sort_order' => 'sometimes|integer|between:0,999',
            'is_active'  => 'sometimes|boolean',
        ], ['name' => 'نام', 'slug' => 'شناسه']);

        $fields = [];
        $params = [];
        foreach (['name', 'slug', 'sort_order', 'is_active'] as $field) {
            if (array_key_exists($field, $data)) {
                $fields[] = "{$field} = ?";
                $params[] = $data[$field];
            }
        }
        if ($fields !== []) {
            $fields[] = 'updated_at = NOW()';
            $params[] = $id;
            Db::run('UPDATE provinces SET ' . implode(', ', $fields) . ' WHERE id = ?', $params);
        }

        AuditService::record((int) $request->admin['id'], 'province.updated', 'province', (string) $id, $province, $data, $request);

        return Response::ok(Db::one('SELECT * FROM provinces WHERE id = ?', [$id]));
    }

    public static function cities(Request $request): Response
    {
        $provinceId = (int) $request->input('province_id', 0);
        $where = ['1 = 1'];
        $params = [];
        if ($provinceId > 0) {
            $where[] = 'c.province_id = ?';
            $params[] = $provinceId;
        }

        $rows = Db::all(
            'SELECT c.id, c.province_id, p.name AS province_name, c.name, c.slug, c.latitude, c.longitude, c.is_active
             FROM cities c JOIN provinces p ON p.id = c.province_id
             WHERE ' . implode(' AND ', $where) . ' ORDER BY p.sort_order, c.name',
            $params
        );

        return Response::ok($rows);
    }

    public static function storeCity(Request $request): Response
    {
        $data = Validator::validate($request->body(), [
            'province_id' => 'required|integer|exists:provinces,id',
            'name'        => 'required|string|min:2|max:100',
            'slug'        => 'nullable|string|min:2|max:120|regex:/^[a-z0-9-]+$/',
            'latitude'    => 'nullable|numeric|lat',
            'longitude'   => 'nullable|numeric|lng',
            'is_active'   => 'nullable|boolean',
        ], ['name' => 'نام', 'province_id' => 'استان', 'latitude' => 'عرض', 'longitude' => 'طول']);

        $id = Db::insert(
            'INSERT INTO cities (province_id, name, slug, latitude, longitude, is_active, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())',
            [
                $data['province_id'],
                $data['name'],
                $data['slug'] ?? 'city-' . strtolower(Ids::publicId(6)),
                $data['latitude'] ?? null,
                $data['longitude'] ?? null,
                $data['is_active'] ?? 1,
            ]
        );

        AuditService::record((int) $request->admin['id'], 'city.created', 'city', (string) $id, null, $data, $request);

        return Response::ok(Db::one('SELECT * FROM cities WHERE id = ?', [$id]), null, 201);
    }

    public static function updateCity(Request $request): Response
    {
        $id = (int) ($request->params['id'] ?? 0);
        $city = Db::one('SELECT * FROM cities WHERE id = ?', [$id]);
        if ($city === null) {
            throw new HttpException(404, 'CITY_NOT_FOUND', 'شهر پیدا نشد.');
        }

        $data = Validator::validate($request->body(), [
            'province_id' => 'sometimes|integer|exists:provinces,id',
            'name'        => 'sometimes|string|min:2|max:100',
            'slug'        => 'sometimes|string|min:2|max:120|regex:/^[a-z0-9-]+$/',
            'latitude'    => 'nullable|numeric|lat',
            'longitude'   => 'nullable|numeric|lng',
            'is_active'   => 'sometimes|boolean',
        ]);

        $fields = [];
        $params = [];
        foreach (['province_id', 'name', 'slug', 'latitude', 'longitude', 'is_active'] as $field) {
            if (array_key_exists($field, $data)) {
                $fields[] = "{$field} = ?";
                $params[] = $data[$field];
            }
        }
        if ($fields !== []) {
            $fields[] = 'updated_at = NOW()';
            $params[] = $id;
            Db::run('UPDATE cities SET ' . implode(', ', $fields) . ' WHERE id = ?', $params);
        }

        AuditService::record((int) $request->admin['id'], 'city.updated', 'city', (string) $id, $city, $data, $request);

        return Response::ok(Db::one('SELECT * FROM cities WHERE id = ?', [$id]));
    }

    public static function products(Request $request): Response
    {
        return Response::ok(Db::all('SELECT * FROM donation_products ORDER BY sort_order, amount_toman'));
    }

    public static function storeProduct(Request $request): Response
    {
        $data = self::validateProduct($request);
        $store = in_array($data['store'] ?? 'myket', ['myket', 'bazaar'], true) ? $data['store'] : 'myket';
        $id = Db::insert(
            'INSERT INTO donation_products (store, product_id, title, amount_toman, is_active, sort_order, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())',
            [$store, $data['product_id'], $data['title'], $data['amount_toman'], $data['is_active'] ?? 1, $data['sort_order'] ?? 0]
        );
        AuditService::record((int) $request->admin['id'], 'donation_product.created', 'donation_product', (string) $id, null, $data, $request);

        return Response::ok(Db::one('SELECT * FROM donation_products WHERE id = ?', [$id]), null, 201);
    }

    public static function updateProduct(Request $request): Response
    {
        $id = (int) ($request->params['id'] ?? 0);
        $product = Db::one('SELECT * FROM donation_products WHERE id = ?', [$id]);
        if ($product === null) {
            throw new HttpException(404, 'PRODUCT_NOT_FOUND', 'محصول پیدا نشد.');
        }

        $data = self::validateProduct($request, true);
        $fields = [];
        $params = [];
        foreach (['store', 'product_id', 'title', 'amount_toman', 'is_active', 'sort_order'] as $field) {
            if (array_key_exists($field, $data)) {
                $fields[] = "{$field} = ?";
                $params[] = $data[$field];
            }
        }
        if ($fields !== []) {
            $fields[] = 'updated_at = NOW()';
            $params[] = $id;
            Db::run('UPDATE donation_products SET ' . implode(', ', $fields) . ' WHERE id = ?', $params);
        }

        AuditService::record((int) $request->admin['id'], 'donation_product.updated', 'donation_product', (string) $id, $product, $data, $request);

        return Response::ok(Db::one('SELECT * FROM donation_products WHERE id = ?', [$id]));
    }

    public static function destroyProduct(Request $request): Response
    {
        $id = (int) ($request->params['id'] ?? 0);
        Db::run('UPDATE donation_products SET is_active = 0, updated_at = NOW() WHERE id = ?', [$id]);
        AuditService::record((int) $request->admin['id'], 'donation_product.disabled', 'donation_product', (string) $id, null, null, $request);

        return Response::ok(['disabled' => true]);
    }

    /** @return array<string, mixed> */
    private static function validateProduct(Request $request, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';

        return Validator::validate($request->body(), [
            'store'        => 'nullable|string|in:myket,bazaar',
            'product_id'   => "{$required}|string|min:3|max:100|regex:/^[A-Za-z0-9._-]+$/",
            'title'        => "{$required}|string|min:2|max:100",
            'amount_toman' => "{$required}|integer|between:1000,50000000",
            'is_active'    => 'nullable|boolean',
            'sort_order'   => 'nullable|integer|between:0,999',
        ], ['store' => 'فروشگاه', 'product_id' => 'شناسه محصول', 'title' => 'عنوان', 'amount_toman' => 'مبلغ']);
    }

    private static function normalize(string $key, mixed $value): string
    {
        $rule = self::EDITABLE[$key];
        [$type, $min, $max] = array_pad(explode(':', $rule), 3, null);

        switch ($type) {
            case 'bool':
                return filter_var($value, FILTER_VALIDATE_BOOL) ? 'true' : 'false';

            case 'int':
                if (!is_numeric($value)) {
                    throw new HttpException(422, 'VALIDATION_ERROR', "مقدار {$key} باید عدد باشد.");
                }
                $int = (int) $value;
                if ($int < (int) $min || $int > (int) $max) {
                    throw new HttpException(422, 'VALIDATION_ERROR', "مقدار {$key} باید بین {$min} و {$max} باشد.");
                }

                return (string) $int;

            case 'float':
                if (!is_numeric($value)) {
                    throw new HttpException(422, 'VALIDATION_ERROR', "مقدار {$key} باید عدد باشد.");
                }
                $float = (float) $value;
                if ($float < (float) $min || $float > (float) $max) {
                    throw new HttpException(422, 'VALIDATION_ERROR', "مقدار {$key} خارج از محدوده مجاز است.");
                }

                return (string) $float;

            case 'email':
                $email = filter_var($value, FILTER_VALIDATE_EMAIL);
                if ($email === false) {
                    throw new HttpException(422, 'VALIDATION_ERROR', 'ایمیل پشتیبانی معتبر نیست.');
                }

                return (string) $email;

            case 'url_or_empty':
                $url = trim((string) $value);
                if ($url === '') {
                    return '';
                }
                if (filter_var($url, FILTER_VALIDATE_URL) === false) {
                    throw new HttpException(422, 'VALIDATION_ERROR', 'نشانی وارد‌شده معتبر نیست.');
                }

                return $url;

            default:
                $text = trim((string) $value);
                if (mb_strlen($text) < (int) $min || mb_strlen($text) > (int) $max) {
                    throw new HttpException(422, 'VALIDATION_ERROR', "طول {$key} معتبر نیست.");
                }

                return $text;
        }
    }
}

<?php

declare(strict_types=1);

namespace NazriYab\Controllers;

use NazriYab\Core\Db;
use NazriYab\Core\Config;
use NazriYab\Core\Request;
use NazriYab\Core\Response;
use NazriYab\Services\DonationService;
use NazriYab\Services\LegalService;
use NazriYab\Services\SettingService;
use NazriYab\Services\StatsService;

final class PublicController
{
    public static function health(Request $request): Response
    {
        return Response::ok([
            'status'  => 'ok',
            'time'    => date('c'),
            'database'=> Db::ping(),
            'version' => 'v1',
        ]);
    }

    public static function settings(Request $request): Response
    {
        $settings = SettingService::publicSettings();
        $brand = [
            'name'          => $settings['brand_name'] ?? 'نذری‌یاب',
            'tagline'       => $settings['brand_tagline'] ?? 'نذری نزدیک تو، با کمک مردم',
            'support_email' => $settings['support_email'] ?? 'founder@yourlifeos.ir',
            'founder_name'  => $settings['founder_name'] ?? 'Amiraligrr',
            'founder_url'   => $settings['founder_url'] ?? 'https://github.com/amiraligrr',
            'android_url'   => $settings['myket_download_url'] ?? '',
            'android_url_bazaar' => $settings['bazaar_download_url'] ?? '',
        ];

        return Response::ok([
            'brand'  => $brand,
            'flags'  => [
                'ads_enabled'       => SettingService::bool('ads_enabled', true),
                'public_stats'      => SettingService::bool('public_stats', true),
                'public_donation_sum' => SettingService::bool('public_donation_sum', false),
            ],
            'map' => [
                'lat'  => SettingService::float('map_default_lat', 35.6892),
                'lng'  => SettingService::float('map_default_lng', 51.3890),
                'zoom' => SettingService::int('map_default_zoom', 11),
            ],
            'legal' => [
                'terms_version'   => SettingService::currentLegalVersion('terms'),
                'privacy_version' => SettingService::currentLegalVersion('privacy'),
            ],
            'settings' => $settings,
        ]);
    }

    public static function stats(Request $request): Response
    {
        return Response::ok(StatsService::publicStats());
    }

    public static function provinces(Request $request): Response
    {
        $rows = Db::all('SELECT id, name, slug FROM provinces WHERE is_active = 1 ORDER BY sort_order, name');

        return Response::ok($rows);
    }

    public static function cities(Request $request): Response
    {
        $provinceId = (int) $request->input('province_id', 0);
        if ($provinceId > 0) {
            $rows = Db::all(
                'SELECT id, province_id, name, slug, latitude, longitude FROM cities
                 WHERE province_id = ? AND is_active = 1 ORDER BY name',
                [$provinceId]
            );
        } else {
            $rows = Db::all(
                'SELECT id, province_id, name, slug, latitude, longitude FROM cities
                 WHERE is_active = 1 ORDER BY province_id, name'
            );
        }

        return Response::ok(array_map(static fn (array $row): array => [
            'id'          => (int) $row['id'],
            'province_id' => (int) $row['province_id'],
            'name'        => $row['name'],
            'slug'        => $row['slug'],
            'latitude'    => $row['latitude'] !== null ? (float) $row['latitude'] : null,
            'longitude'   => $row['longitude'] !== null ? (float) $row['longitude'] : null,
        ], $rows));
    }

    public static function legal(Request $request): Response
    {
        $type = (string) ($request->params['type'] ?? '');
        if (!in_array($type, ['terms', 'privacy'], true)) {
            return Response::error('NOT_FOUND', 'متن مورد نظر پیدا نشد.', 404);
        }

        return Response::ok(LegalService::active($type));
    }

    public static function donationProducts(Request $request): Response
    {
        $store = (string) ($request->input('store', '') ?: '');
        if ($store !== '' && !in_array($store, DonationService::STORES, true)) {
            $store = '';
        }

        return Response::ok([
            'products' => DonationService::products($store !== '' ? $store : null),
            'stores'   => [
                'myket'  => ['enabled' => (bool) Config::get('myket.enabled', false)],
                'bazaar' => ['enabled' => (bool) Config::get('bazaar.enabled', false)],
            ],
        ]);
    }

    public static function supporters(Request $request): Response
    {
        return Response::ok([
            'supporters' => DonationService::publicSupporters(60),
            'totals'     => DonationService::publicTotals(),
        ]);
    }
}

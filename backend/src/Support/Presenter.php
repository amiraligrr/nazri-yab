<?php

declare(strict_types=1);

namespace NazriYab\Support;

use NazriYab\Core\Config;

final class Presenter
{
    public static function url(string $path): string
    {
        return rtrim((string) Config::get('url', ''), '/') . '/' . ltrim($path, '/');
    }

    public static function imageUrl(string $publicId, int $imageId): string
    {
        return self::url('/api/v1/reports/' . $publicId . '/images/' . $imageId);
    }

    /** @param array<string, mixed> $row */
    public static function reportSummary(array $row, ?int $imageId = null, string $publicId = ''): array
    {
        return [
            'public_id'     => $row['public_id'],
            'title'         => $row['title'],
            'menu'          => $row['menu'],
            'report_type'   => $row['report_type'],
            'food_category' => $row['food_category'],
            'city'          => $row['city_name'] ?? null,
            'province'      => $row['province_name'] ?? null,
            'address'       => $row['address'],
            'latitude'      => (float) $row['latitude'],
            'longitude'     => (float) $row['longitude'],
            'starts_at'     => $row['starts_at'],
            'ends_at'       => $row['ends_at'],
            'distance_km'   => isset($row['distance_km']) ? round((float) $row['distance_km'], 2) : null,
            'image_url'     => $imageId !== null ? self::imageUrl($publicId !== '' ? $publicId : (string) $row['public_id'], $imageId) : null,
        ];
    }

    /**
     * @param array<string, mixed> $row
     * @param array<int, array<string, mixed>> $images
     * @return array<string, mixed>
     */
    public static function reportDetail(array $row, array $images): array
    {
        $publicId = (string) $row['public_id'];

        return [
            'public_id'       => $publicId,
            'title'           => $row['title'],
            'description'     => $row['description'],
            'menu'            => $row['menu'],
            'report_type'     => $row['report_type'],
            'ownership'       => $row['ownership'],
            'food_category'   => $row['food_category'],
            'province'        => ['id' => (int) $row['province_id'], 'name' => $row['province_name'] ?? null],
            'city'            => ['id' => (int) $row['city_id'], 'name' => $row['city_name'] ?? null],
            'address'         => $row['address'],
            'latitude'        => (float) $row['latitude'],
            'longitude'       => (float) $row['longitude'],
            'starts_at'       => $row['starts_at'],
            'ends_at'         => $row['ends_at'],
            'status'          => $row['status'],
            'is_active'       => $row['status'] === 'approved'
                && strtotime((string) $row['starts_at']) <= time()
                && strtotime((string) $row['ends_at']) >= time()
                && ($row['closed_at'] ?? null) === null,
            'image_urls'      => array_map(static fn (array $image): string => self::imageUrl($publicId, (int) $image['id']), $images),
            'images'          => array_map(static fn (array $image): array => [
                'id'     => (int) $image['id'],
                'url'    => self::imageUrl($publicId, (int) $image['id']),
                'width'  => (int) $image['width'],
                'height' => (int) $image['height'],
            ], $images),
            'view_count'      => (int) ($row['view_count'] ?? 0),
            'created_at'      => $row['created_at'],
            'distance_km'     => isset($row['distance_km']) ? round((float) $row['distance_km'], 2) : null,
        ];
    }

    /** @param array<string, mixed> $row */
    public static function donation(array $row): array
    {
        return [
            'public_id'    => $row['public_id'],
            'amount_toman' => (int) $row['amount_toman'],
            'status'       => $row['status'],
            'provider'     => $row['provider'],
            'store'        => $row['provider'],
            'verification_method' => $row['verification_method'] ?? null,
            'display_name' => $row['display_name'],
            'show_name'    => (bool) $row['show_name'],
            'created_at'   => $row['created_at'],
            'verified_at'  => $row['verified_at'],
            'receipt'      => $row['status'] === 'verified' ? self::url('/api/v1/donations/' . $row['public_id']) : null,
        ];
    }

    /** @param array<string, mixed> $row */
    public static function advertisement(array $row): array
    {
        return [
            'id'          => (int) $row['id'],
            'title'       => $row['title'],
            'image_url'   => self::url('/api/v1/ads/' . $row['id'] . '/image'),
            'target_url'  => $row['target_url'],
            'placement'   => $row['placement'],
            'starts_at'   => $row['starts_at'],
            'ends_at'     => $row['ends_at'],
        ];
    }
}

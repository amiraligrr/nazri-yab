<?php

declare(strict_types=1);

namespace NazriYab\Support;

final class Geo
{
    public const IRAN_BOUNDS = [
        'min_lat' => 24.5,
        'max_lat' => 40.5,
        'min_lng' => 43.5,
        'max_lng' => 64.5,
    ];

    public static function inIran(float $lat, float $lng): bool
    {
        return $lat >= self::IRAN_BOUNDS['min_lat']
            && $lat <= self::IRAN_BOUNDS['max_lat']
            && $lng >= self::IRAN_BOUNDS['min_lng']
            && $lng <= self::IRAN_BOUNDS['max_lng'];
    }

    /** Great-circle distance in kilometres (haversine). */
    public static function distanceKm(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $earth = 6371.0;
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);
        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;

        return $earth * 2 * atan2(sqrt($a), sqrt(max(0.0, 1 - $a)));
    }

    /**
     * SQL expression (with three positional bindings: lat, lng, lat) for
     * haversine distance in kilometres. LEAST guards against floating error.
     */
    public static function distanceSql(string $latitudeColumn = 'latitude', string $longitudeColumn = 'longitude'): string
    {
        return "(6371 * ACOS(LEAST(1.0, COS(RADIANS(?)) * COS(RADIANS({$latitudeColumn}))"
            . " * COS(RADIANS({$longitudeColumn}) - RADIANS(?))"
            . " + SIN(RADIANS(?)) * SIN(RADIANS({$latitudeColumn})))))";
    }

    /**
     * Bounding box used to prefilter rows before the exact haversine check.
     *
     * @return array{min_lat:float,max_lat:float,min_lng:float,max_lng:float}
     */
    public static function boundingBox(float $lat, float $lng, float $radiusKm): array
    {
        $latDelta = $radiusKm / 111.32;
        $cos = max(0.01, cos(deg2rad($lat)));
        $lngDelta = $radiusKm / (111.32 * $cos);

        return [
            'min_lat' => max(-90, $lat - $latDelta),
            'max_lat' => min(90, $lat + $latDelta),
            'min_lng' => max(-180, $lng - $lngDelta),
            'max_lng' => min(180, $lng + $lngDelta),
        ];
    }
}

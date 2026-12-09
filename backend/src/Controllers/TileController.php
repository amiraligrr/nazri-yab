<?php

declare(strict_types=1);

namespace NazriYab\Controllers;

use NazriYab\Core\Config;
use NazriYab\Core\HttpException;
use NazriYab\Core\Request;
use NazriYab\Core\Response;

/**
 * Same-origin tile proxy. Some Iranian networks cannot reach CARTO/OSM
 * directly, while the hosting server can. Tiles are cached on disk so the
 * upstream is hit only once per tile.
 */
final class TileController
{
    public static function show(Request $request): Response
    {
        $style = (string) ($request->params['style'] ?? 'light');
        if (!in_array($style, ['light', 'dark'], true)) {
            throw new HttpException(404, 'TILE_NOT_FOUND', 'سبک نقشه پشتیبانی نمی‌شود.');
        }

        $z = (int) ($request->params['z'] ?? -1);
        $x = (int) ($request->params['x'] ?? -1);
        $yPart = (string) ($request->params['y'] ?? '');
        $y = (int) preg_replace('/\D/', '', $yPart);

        if ($z < 0 || $z > 19 || $x < 0 || $y < 0 || $x >= (2 ** $z) || $y >= (2 ** $z)) {
            throw new HttpException(404, 'TILE_NOT_FOUND', 'مختصات تایل معتبر نیست.');
        }

        $version = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) Config::get('map_tiles.cache_version', '2'));
        $directory = NAZRIYAB_BACKEND . '/storage/tiles/' . $version . '/' . $style . '/' . $z . '/' . $x;
        $file = $directory . '/' . $y . '.png';

        if (!is_file($file)) {
            self::fetch($style, $z, $x, $y, $file, $directory);
        }

        if (!is_file($file)) {
            throw new HttpException(404, 'TILE_NOT_FOUND', 'تایل در دسترس نیست.');
        }

        $etag = '"' . md5_file($file) . '"';
        if (($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag) {
            http_response_code(304);
            header('ETag: ' . $etag);
            exit;
        }

        header('Content-Type: image/png');
        header('Content-Length: ' . filesize($file));
        header('Cache-Control: public, max-age=2592000, immutable');
        header('ETag: ' . $etag);
        header('X-Content-Type-Options: nosniff');
        readfile($file);
        exit;
    }

    private static function fetch(string $style, int $z, int $x, int $y, string $file, string $directory): void
    {
        $provider = (string) Config::get('map_tiles.provider', 'carto');
        $headers = [];

        if ($provider === 'mapir') {
            $template = 'https://map.ir/shiveh/{z}/{x}/{y}.png';
            $key = (string) Config::get('map_tiles.mapir_key', '');
            if ($key !== '') {
                $headers[] = 'x-api-key: ' . $key;
            }
        } else {
            $template = (string) Config::get(
                'map_tiles.' . $style,
                $style === 'dark'
                    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
                    : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
            );
        }

        $url = str_replace(
            ['{s}', '{z}', '{x}', '{y}', '{r}'],
            [['a', 'b', 'c'][random_int(0, 2)], (string) $z, (string) $x, (string) $y, ''],
            $template
        );

        $curl = curl_init($url);
        curl_setopt_array($curl, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 15,
            CURLOPT_CONNECTTIMEOUT => 8,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_MAXREDIRS      => 2,
            CURLOPT_USERAGENT      => 'NazriYab/1.0 (tile cache)',
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_HTTPHEADER     => $headers,
        ]);
        $body = curl_exec($curl);
        $status = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
        $type = (string) curl_getinfo($curl, CURLINFO_CONTENT_TYPE);
        curl_close($curl);

        if ($status !== 200 || !is_string($body) || $body === '' || !str_contains($type, 'image')) {
            return;
        }

        if (!is_dir($directory) && !mkdir($directory, 0750, true) && !is_dir($directory)) {
            return;
        }

        $temp = $file . '.' . bin2hex(random_bytes(4)) . '.tmp';
        if (file_put_contents($temp, $body, LOCK_EX) !== false) {
            @chmod($temp, 0640);
            @rename($temp, $file);
        } else {
            @unlink($temp);
        }
    }
}

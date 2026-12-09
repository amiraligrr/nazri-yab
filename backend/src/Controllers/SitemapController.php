<?php

declare(strict_types=1);

namespace NazriYab\Controllers;

use NazriYab\Core\Config;
use NazriYab\Core\Db;
use NazriYab\Core\Request;
use NazriYab\Core\Response;

final class SitemapController
{
    public static function index(Request $request): Response
    {
        $base = rtrim((string) Config::get('url', ''), '/');
        $today = date('Y-m-d');
        $urls = [
            ['loc' => $base . '/', 'lastmod' => $today, 'changefreq' => 'daily', 'priority' => '1.0'],
            ['loc' => $base . '/app/', 'lastmod' => $today, 'changefreq' => 'hourly', 'priority' => '0.9'],
            ['loc' => $base . '/app/map/', 'lastmod' => $today, 'changefreq' => 'hourly', 'priority' => '0.9'],
            ['loc' => $base . '/onboarding/', 'lastmod' => $today, 'changefreq' => 'monthly', 'priority' => '0.6'],
            ['loc' => $base . '/app/support/', 'lastmod' => $today, 'changefreq' => 'monthly', 'priority' => '0.5'],
            ['loc' => $base . '/terms/', 'lastmod' => $today, 'changefreq' => 'yearly', 'priority' => '0.3'],
            ['loc' => $base . '/privacy/', 'lastmod' => $today, 'changefreq' => 'yearly', 'priority' => '0.3'],
        ];

        try {
            $reports = Db::all(
                "SELECT public_id, updated_at FROM reports
                 WHERE status = 'approved' AND deleted_at IS NULL AND closed_at IS NULL
                   AND starts_at <= NOW() AND ends_at >= NOW()
                 ORDER BY updated_at DESC LIMIT 5000"
            );
            foreach ($reports as $report) {
                $urls[] = [
                    'loc' => $base . '/app/report?id=' . rawurlencode((string) $report['public_id']),
                    'lastmod' => substr((string) $report['updated_at'], 0, 10),
                    'changefreq' => 'hourly',
                    'priority' => '0.8',
                ];
            }
        } catch (\Throwable) {
        }

        $xml = '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
        $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
        foreach ($urls as $url) {
            $xml .= '  <url>';
            $xml .= '<loc>' . htmlspecialchars($url['loc'], ENT_XML1 | ENT_QUOTES, 'UTF-8') . '</loc>';
            $xml .= '<lastmod>' . htmlspecialchars($url['lastmod'], ENT_XML1 | ENT_QUOTES, 'UTF-8') . '</lastmod>';
            $xml .= '<changefreq>' . $url['changefreq'] . '</changefreq>';
            $xml .= '<priority>' . $url['priority'] . '</priority>';
            $xml .= "</url>\n";
        }
        $xml .= '</urlset>';

        return Response::xml($xml);
    }
}

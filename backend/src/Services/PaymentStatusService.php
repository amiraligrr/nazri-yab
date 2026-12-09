<?php

declare(strict_types=1);

namespace NazriYab\Services;

use NazriYab\Core\Config;
use NazriYab\Core\Db;

final class PaymentStatusService
{
    /** @return array<string, mixed> */
    public static function status(): array
    {
        $myket = (array) Config::get('myket', []);
        $bazaar = (array) Config::get('bazaar', []);

        $products = ['myket' => 0, 'bazaar' => 0];
        try {
            foreach (Db::all('SELECT store, COUNT(*) AS total FROM donation_products WHERE is_active = 1 GROUP BY store') as $row) {
                $products[(string) $row['store']] = (int) $row['total'];
            }
        } catch (\Throwable) {
        }

        $myketConfigured = trim((string) ($myket['public_key'] ?? '')) !== ''
            && trim((string) ($myket['package_name'] ?? '')) !== '';
        $bazaarConfigured = trim((string) ($bazaar['client_id'] ?? '')) !== ''
            && trim((string) ($bazaar['client_secret'] ?? '')) !== ''
            && trim((string) ($bazaar['refresh_token'] ?? '')) !== ''
            && trim((string) ($bazaar['package_name'] ?? '')) !== '';

        return [
            'myket' => [
                'enabled'      => (bool) ($myket['enabled'] ?? false),
                'configured'   => $myketConfigured,
                'package_name' => (string) ($myket['package_name'] ?? ''),
                'products'     => $products['myket'],
                'ready'        => (bool) ($myket['enabled'] ?? false) && $myketConfigured && $products['myket'] > 0,
                'missing'      => array_values(array_filter([
                    !($myket['enabled'] ?? false) ? 'MYKET_ENABLED' : null,
                    trim((string) ($myket['public_key'] ?? '')) === '' ? 'MYKET_PUBLIC_KEY' : null,
                    trim((string) ($myket['package_name'] ?? '')) === '' ? 'MYKET_PACKAGE_NAME' : null,
                    $products['myket'] === 0 ? 'PRODUCTS' : null,
                ])),
            ],
            'bazaar' => [
                'enabled'      => (bool) ($bazaar['enabled'] ?? false),
                'configured'   => $bazaarConfigured,
                'package_name' => (string) ($bazaar['package_name'] ?? ''),
                'products'     => $products['bazaar'],
                'ready'        => (bool) ($bazaar['enabled'] ?? false) && $bazaarConfigured && $products['bazaar'] > 0,
                'missing'      => array_values(array_filter([
                    !($bazaar['enabled'] ?? false) ? 'BAZAAR_ENABLED' : null,
                    trim((string) ($bazaar['client_id'] ?? '')) === '' ? 'BAZAAR_CLIENT_ID' : null,
                    trim((string) ($bazaar['client_secret'] ?? '')) === '' ? 'BAZAAR_CLIENT_SECRET' : null,
                    trim((string) ($bazaar['refresh_token'] ?? '')) === '' ? 'BAZAAR_REFRESH_TOKEN' : null,
                    trim((string) ($bazaar['package_name'] ?? '')) === '' ? 'BAZAAR_PACKAGE_NAME' : null,
                    $products['bazaar'] === 0 ? 'PRODUCTS' : null,
                ])),
            ],
        ];
    }
}

<?php

declare(strict_types=1);

namespace NazriYab\Services;

use NazriYab\Core\Config;
use NazriYab\Core\HttpException;
use NazriYab\Core\Log;

/**
 * Cafe Bazaar server-side purchase verification.
 *
 * Bazaar's Developers API validates a purchase token with the merchant's OAuth
 * credentials. The access token is cached in app_settings and refreshed via the
 * refresh token when needed. No credential is ever logged.
 */
final class BazaarVerifier
{
    /**
     * @return array<string, mixed> verification response
     */
    public static function verify(string $productId, string $purchaseToken): array
    {
        $config = (array) Config::get('bazaar', []);
        if (!($config['enabled'] ?? false)) {
            throw new HttpException(503, 'PAYMENTS_DISABLED', 'پرداخت درون‌برنامه‌ای بازار هنوز فعال نشده است.');
        }

        $package = (string) ($config['package_name'] ?? '');
        if ($package === '' || $purchaseToken === '' || $productId === '') {
            throw new HttpException(503, 'PAYMENT_NOT_CONFIGURED', 'پیکربندی پرداخت بازار کامل نیست.');
        }

        $attempt = 0;
        while ($attempt < 2) {
            $attempt++;
            $accessToken = self::accessToken($attempt > 1);
            $url = rtrim((string) $config['api_base'], '/')
                . '/devapi/v2/api/validate/' . rawurlencode($package)
                . '/inapp/' . rawurlencode($productId)
                . '/purchases/' . rawurlencode($purchaseToken)
                . '?access_token=' . rawurlencode($accessToken);

            [$status, $body] = self::request('POST', $url);

            if ($status === 401 && $attempt === 1) {
                SettingService::set('bazaar_access_token', '');
                continue;
            }

            if ($status !== 200) {
                Log::warning('bazaar', 'Purchase verification failed.', ['status' => $status, 'product' => $productId]);
                throw new HttpException(422, 'PAYMENT_VERIFICATION_FAILED', 'تأیید پرداخت بازار انجام نشد. مبلغی ثبت نشد.');
            }

            $data = json_decode($body, true);
            if (!is_array($data)) {
                throw new HttpException(422, 'PAYMENT_VERIFICATION_FAILED', 'پاسخ بازار معتبر نیست.');
            }

            $purchaseState = (int) ($data['purchaseState'] ?? -1);
            if ($purchaseState !== 0) {
                throw new HttpException(422, 'PAYMENT_NOT_COMPLETED', 'این خرید در بازار تکمیل نشده است.');
            }

            return $data;
        }

        throw new HttpException(422, 'PAYMENT_VERIFICATION_FAILED', 'تأیید پرداخت بازار انجام نشد.');
    }

    private static function accessToken(bool $forceRefresh = false): string
    {
        $stored = SettingService::get('bazaar_access_token', '');
        $expiresAt = (int) SettingService::get('bazaar_access_token_expires_at', 0);

        if (!$forceRefresh && is_string($stored) && $stored !== '' && $expiresAt > time() + 60) {
            return $stored;
        }

        $config = (array) Config::get('bazaar', []);
        $clientId = (string) ($config['client_id'] ?? '');
        $clientSecret = (string) ($config['client_secret'] ?? '');
        $refreshToken = (string) ($config['refresh_token'] ?? '');

        if ($clientId === '' || $clientSecret === '' || $refreshToken === '') {
            throw new HttpException(503, 'PAYMENT_NOT_CONFIGURED', 'اطلاعات OAuth بازار تنظیم نشده است.');
        }

        $url = rtrim((string) $config['api_base'], '/') . '/devapi/v2/auth/token/';
        [$status, $body] = self::request('POST', $url, http_build_query([
            'grant_type'    => 'refresh_token',
            'client_id'     => $clientId,
            'client_secret' => $clientSecret,
            'refresh_token' => $refreshToken,
        ]));

        if ($status !== 200) {
            Log::error('bazaar', 'Could not refresh Bazaar access token.', ['status' => $status]);
            throw new HttpException(503, 'PAYMENT_NOT_CONFIGURED', 'اتصال به سرویس پرداخت بازار برقرار نشد.');
        }

        $data = json_decode($body, true);
        $token = is_array($data) ? (string) ($data['access_token'] ?? '') : '';
        if ($token === '') {
            throw new HttpException(503, 'PAYMENT_NOT_CONFIGURED', 'توکن دسترسی بازار دریافت نشد.');
        }

        $expiresIn = is_array($data) ? (int) ($data['expires_in'] ?? 3600) : 3600;
        SettingService::set('bazaar_access_token', $token);
        SettingService::set('bazaar_access_token_expires_at', (string) (time() + max(300, $expiresIn - 60)));

        return $token;
    }

    /** @return array{0:int,1:string} */
    private static function request(string $method, string $url, ?string $payload = null): array
    {
        $curl = curl_init($url);
        $options = [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 20,
            CURLOPT_CONNECTTIMEOUT => 8,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_USERAGENT      => 'NazriYab/1.0',
            CURLOPT_SSL_VERIFYPEER => true,
        ];
        if ($method === 'POST') {
            $options[CURLOPT_POST] = true;
            $options[CURLOPT_POSTFIELDS] = $payload ?? '';
        }
        curl_setopt_array($curl, $options);
        $body = curl_exec($curl);
        $status = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
        curl_close($curl);

        return [$status, is_string($body) ? $body : ''];
    }
}

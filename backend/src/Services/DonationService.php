<?php

declare(strict_types=1);

namespace NazriYab\Services;

use NazriYab\Core\Config;
use NazriYab\Core\Db;
use NazriYab\Core\HttpException;
use NazriYab\Core\Log;
use NazriYab\Core\Paginator;
use NazriYab\Core\Request;
use NazriYab\Support\Ids;
use NazriYab\Support\Presenter;

final class DonationService
{
    /** @return array<int, array<string, mixed>> */
    public static function products(): array
    {
        $rows = Db::all(
            'SELECT product_id, title, amount_toman FROM donation_products WHERE is_active = 1 ORDER BY sort_order, amount_toman'
        );

        return array_map(static fn (array $row): array => [
            'product_id'   => $row['product_id'],
            'title'        => $row['title'],
            'amount_toman' => (int) $row['amount_toman'],
        ], $rows);
    }

    /**
     * @param array{product_id:string,purchase_token:string,original_json:string,signature:string,show_name?:bool,show_amount?:bool,display_name?:string|null} $data
     * @param array<string, mixed> $user
     * @return array<string, mixed>
     */
    public static function verifyPurchase(array $data, array $user, Request $request): array
    {
        $config = (array) Config::get('myket', []);
        if (!($config['enabled'] ?? false)) {
            throw new HttpException(503, 'PAYMENTS_DISABLED', 'پرداخت درون‌برنامه‌ای هنوز فعال نشده است.');
        }

        $product = Db::one(
            'SELECT product_id, amount_toman FROM donation_products WHERE product_id = ? AND is_active = 1 LIMIT 1',
            [$data['product_id']]
        );
        if ($product === null) {
            throw new HttpException(422, 'UNKNOWN_PRODUCT', 'محصول پرداخت انتخاب‌شده معتبر نیست.');
        }

        $purchase = json_decode($data['original_json'], true);
        if (!is_array($purchase)) {
            throw new HttpException(422, 'INVALID_PAYLOAD', 'داده خرید معتبر نیست.');
        }

        $token = (string) ($purchase['purchaseToken'] ?? $data['purchase_token'] ?? '');
        if ($token === '') {
            throw new HttpException(422, 'INVALID_PAYLOAD', 'شناسه خرید ارسال نشده است.');
        }

        $signatureValid = MyketVerifier::verify(
            $data['original_json'],
            $data['signature'],
            (string) ($config['public_key'] ?? '')
        );

        $productMatches = (string) ($purchase['productId'] ?? '') === (string) $product['product_id']
            || (string) $data['product_id'] === (string) $product['product_id'];
        $purchaseState = (int) ($purchase['purchaseState'] ?? -1);
        $packageName = (string) ($purchase['packageName'] ?? '');
        $expectedPackage = (string) ($config['package_name'] ?? '');
        $packageMatches = $expectedPackage === '' || $packageName === '' || $packageName === $expectedPackage;

        $tokenHash = hash_hmac('sha256', $token, Config::appKey());

        $existing = Db::one('SELECT * FROM donations WHERE purchase_token_hash = ? LIMIT 1', [$tokenHash]);
        if ($existing !== null) {
            if ((int) $existing['user_id'] !== (int) $user['id']) {
                throw new HttpException(409, 'PURCHASE_TOKEN_USED', 'این خرید قبلاً ثبت شده است.');
            }

            return Presenter::donation($existing) + ['duplicate' => true];
        }

        if (!$signatureValid || !$productMatches || $purchaseState !== 0 || !$packageMatches) {
            $reason = !$signatureValid
                ? 'invalid_signature'
                : (!$productMatches ? 'product_mismatch' : ($purchaseState !== 0 ? 'purchase_state_' . $purchaseState : 'package_mismatch'));

            try {
                Db::insert(
                    'INSERT INTO donations
                        (public_id, user_id, product_id, amount_toman, provider, purchase_token_hash,
                         provider_order_id, status, signature_verified, failure_reason, payload_json, created_at, updated_at)
                     VALUES (?, ?, ?, ?, "myket", ?, ?, "failed", 0, ?, ?, NOW(), NOW())',
                    [
                        Ids::publicId(),
                        $user['id'],
                        (string) $product['product_id'],
                        (int) $product['amount_toman'],
                        $tokenHash,
                        isset($purchase['orderId']) ? mb_substr((string) $purchase['orderId'], 0, 150) : null,
                        $reason,
                        self::sanitizePayload($purchase),
                    ]
                );
            } catch (\Throwable) {
                // A concurrent insert may have won the unique constraint.
            }

            Log::warning('donations', 'Myket verification failed.', [
                'user_id' => $user['id'],
                'reason'  => $reason,
            ]);

            throw new HttpException(422, 'PAYMENT_VERIFICATION_FAILED', 'تأیید پرداخت انجام نشد. مبلغی به‌عنوان حمایت ثبت نشد.');
        }

        $displayName = null;
        $showName = (bool) ($data['show_name'] ?? false);
        $showAmount = (bool) ($data['show_amount'] ?? false);

        if ($showName) {
            $displayName = trim((string) ($data['display_name'] ?? ''));
            if ($displayName === '') {
                $showName = false;
            } else {
                $check = ModerationService::check($displayName);
                if ($check['action'] === 'blocked') {
                    // Money is real; never lose it because of a bad display name.
                    $showName = false;
                    $displayName = null;
                } else {
                    $displayName = mb_substr($displayName, 0, 60);
                }
            }
        }

        $publicId = Ids::publicId();
        $donationId = Db::transaction(static function () use ($user, $product, $tokenHash, $purchase, $showName, $showAmount, $displayName, $publicId): int {
            $donationId = Db::insert(
                'INSERT INTO donations
                    (public_id, user_id, product_id, amount_toman, provider, purchase_token_hash,
                     provider_order_id, status, signature_verified, show_name, show_amount, display_name,
                     payload_json, verified_at, created_at, updated_at)
                 VALUES (?, ?, ?, ?, "myket", ?, ?, "verified", 1, ?, ?, ?, ?, NOW(), NOW(), NOW())',
                [
                    $publicId,
                    $user['id'],
                    (string) $product['product_id'],
                    (int) $product['amount_toman'],
                    $tokenHash,
                    isset($purchase['orderId']) ? mb_substr((string) $purchase['orderId'], 0, 150) : null,
                    $showName ? 1 : 0,
                    $showAmount ? 1 : 0,
                    $displayName,
                    self::sanitizePayload($purchase),
                ]
            );

            Db::insert(
                'INSERT INTO donation_events (donation_id, event, detail_json, created_at) VALUES (?, "verified", ?, NOW())',
                [$donationId, json_encode(['provider' => 'myket'], JSON_UNESCAPED_UNICODE)]
            );

            Db::run(
                'INSERT INTO supporters
                    (user_id, display_name, show_public, show_amount, total_toman, donations_count, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, 1, NOW(), NOW())
                 ON DUPLICATE KEY UPDATE
                    display_name = VALUES(display_name),
                    show_public = VALUES(show_public),
                    show_amount = VALUES(show_amount),
                    total_toman = total_toman + VALUES(total_toman),
                    donations_count = donations_count + 1,
                    updated_at = NOW()',
                [
                    $user['id'],
                    $displayName,
                    $showName ? 1 : 0,
                    $showAmount ? 1 : 0,
                    (int) $product['amount_toman'],
                ]
            );

            return $donationId;
        });

        Log::info('donations', 'Verified Myket donation.', [
            'donation_id' => $donationId,
            'user_id'     => $user['id'],
            'amount'      => (int) $product['amount_toman'],
        ]);

        $donation = Db::one('SELECT * FROM donations WHERE id = ?', [$donationId]);

        return Presenter::donation($donation ?? []) + ['duplicate' => false];
    }

    /**
     * @return array{items:array<int,array<string,mixed>>,meta:array<string,mixed>}
     */
    public static function listForUser(int $userId, Request $request): array
    {
        $pagination = Paginator::params($request, 20, 50);
        $total = (int) Db::value('SELECT COUNT(*) FROM donations WHERE user_id = ?', [$userId]);
        $rows = Db::all(
            "SELECT * FROM donations WHERE user_id = ? ORDER BY created_at DESC LIMIT {$pagination['per_page']} OFFSET {$pagination['offset']}",
            [$userId]
        );

        return [
            'items' => array_map(static fn (array $row): array => Presenter::donation($row), $rows),
            'meta'  => ['pagination' => Paginator::meta($total, $pagination['page'], $pagination['per_page'])],
        ];
    }

    /** @return array<string, mixed> */
    public static function findForUser(string $publicId, int $userId): array
    {
        $row = Db::one(
            'SELECT * FROM donations WHERE public_id = ? AND user_id = ?',
            [Ids::normalizePublicId($publicId), $userId]
        );
        if ($row === null) {
            throw new HttpException(404, 'DONATION_NOT_FOUND', 'حمایت پیدا نشد.');
        }

        return Presenter::donation($row);
    }

    /** @return array<int, array<string, mixed>> */
    public static function publicSupporters(int $limit = 60): array
    {
        $limit = max(1, min(200, $limit));
        $rows = Db::all(
            'SELECT display_name, show_amount, total_toman, donations_count
             FROM supporters
             WHERE show_public = 1 AND display_name IS NOT NULL AND donations_count > 0
             ORDER BY total_toman DESC, id ASC
             LIMIT ' . $limit
        );

        return array_map(static fn (array $row): array => [
            'display_name'   => $row['display_name'],
            'show_amount'    => (bool) $row['show_amount'],
            'total_toman'    => (bool) $row['show_amount'] ? (int) $row['total_toman'] : null,
            'donations_count'=> (int) $row['donations_count'],
        ], $rows);
    }

    /** @return array{donors:int,public_total_toman:int} */
    public static function publicTotals(): array
    {
        $donors = (int) Db::value("SELECT COUNT(DISTINCT user_id) FROM donations WHERE status = 'verified'");
        $publicTotal = 0;

        if (SettingService::bool('public_donation_sum', false)) {
            $publicTotal = (int) Db::value('SELECT COALESCE(SUM(total_toman), 0) FROM supporters WHERE show_amount = 1');
        }

        return ['donors' => $donors, 'public_total_toman' => $publicTotal];
    }

    /** @param array<string, mixed> $purchase */
    private static function sanitizePayload(array $purchase): string
    {
        $allowed = ['orderId', 'productId', 'purchaseState', 'purchaseTime', 'packageName', 'developerPayload'];

        return json_encode(array_intersect_key($purchase, array_flip($allowed)), JSON_UNESCAPED_UNICODE) ?: '{}';
    }
}

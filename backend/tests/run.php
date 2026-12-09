<?php

declare(strict_types=1);

/**
 * Dependency-free test harness for pure backend components.
 * Run: php backend/tests/run.php
 */

require __DIR__ . '/../src/autoload.php';

use NazriYab\Core\Validator;
use NazriYab\Services\MyketVerifier;
use NazriYab\Support\Geo;
use NazriYab\Support\Ids;
use NazriYab\Support\PersianText;

$passed = 0;
$failed = 0;

function check(string $name, bool $condition, string $detail = ''): void
{
    global $passed, $failed;

    if ($condition) {
        $passed++;
        echo "  ✓ {$name}\n";
        return;
    }

    $failed++;
    echo "  ✗ {$name}" . ($detail !== '' ? " — {$detail}" : '') . "\n";
}

echo "PersianText\n";
$normalized = PersianText::normalize('كِيف يِب');
check('Arabic kaf/yeh are normalized', $normalized === 'کیف یب', $normalized);
check('ZWNJ is removed', PersianText::normalize("نذری\u{200C}یاب") === 'نذرییاب');
check('Punctuation becomes a boundary', PersianText::normalize('سلام، دنیا!') === 'سلام دنیا');
$tokens = PersianText::tokens(PersianText::normalize('ک ی ر'));
check('spaced-out letters are joined', in_array('کیر', $tokens, true), implode('|', $tokens));
check('repeated letters collapse', PersianText::collapseRepeats('کییییر') === 'کیر');

echo "Geo\n";
$distance = Geo::distanceKm(35.6892, 51.3890, 36.2605, 59.6168);
check('Tehran → Mashhad is ~740km', $distance > 700 && $distance < 800, (string) $distance);
check('Iran bounds accept Tehran', Geo::inIran(35.6892, 51.3890));
check('Iran bounds reject London', !Geo::inIran(51.5074, -0.1278));
$box = Geo::boundingBox(35.6892, 51.3890, 10);
check('bounding box contains center', $box['min_lat'] < 35.6892 && $box['max_lat'] > 35.6892);

echo "Ids\n";
$id = Ids::publicId();
check('public id length', strlen($id) === 12, $id);
check('public id alphabet', preg_match('/^[0-9A-HJKM-NP-TV-Z]{12}$/', $id) === 1, $id);

echo "Validator\n";
$phone = Validator::validate(['phone' => '۰۹۱۲۳۴۵۶۷۸۹'], ['phone' => 'required|phone']);
check('Persian digits phone is accepted', $phone['phone'] === '۰۹۱۲۳۴۵۶۷۸۹');
try {
    Validator::validate(['phone' => '123'], ['phone' => 'required|phone']);
    check('invalid phone rejected', false);
} catch (\NazriYab\Core\HttpException $exception) {
    check('invalid phone rejected', $exception->status === 422);
}

echo "Myket signature\n";
$key = openssl_pkey_new(['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA]);
$details = openssl_pkey_get_details($key);
$publicPem = $details['key'];
$payload = json_encode(['productId' => 'nazriyab_support_10000', 'purchaseToken' => 'test-token', 'purchaseState' => 0]);
openssl_sign($payload, $signature, $key, OPENSSL_ALGO_SHA1);
check('valid signature accepted', MyketVerifier::verify($payload, base64_encode($signature), $publicPem));
check('tampered payload rejected', !MyketVerifier::verify($payload . 'x', base64_encode($signature), $publicPem));
check('garbage signature rejected', !MyketVerifier::verify($payload, base64_encode('bad'), $publicPem));

echo "\n{$passed} passed, {$failed} failed\n";
exit($failed === 0 ? 0 : 1);

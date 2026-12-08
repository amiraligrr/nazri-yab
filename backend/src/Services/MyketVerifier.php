<?php

declare(strict_types=1);

namespace NazriYab\Services;

final class MyketVerifier
{
    /**
     * Verifies a Myket in-app purchase signature.
     *
     * Myket's billing client (myketstore/myket-billing-client, a fork of the
     * Google IAB v3 library) signs the purchase JSON with SHA1withRSA. The
     * algorithm is dictated by the SDK, not chosen by this project.
     */
    public static function verify(string $purchaseJson, string $signatureBase64, string $publicKey): bool
    {
        $key = self::loadPublicKey($publicKey);
        if ($key === null) {
            return false;
        }

        $signature = base64_decode($signatureBase64, true);
        if ($signature === false || $signature === '') {
            return false;
        }

        $result = openssl_verify($purchaseJson, $signature, $key, OPENSSL_ALGO_SHA1);

        return $result === 1;
    }

    public static function loadPublicKey(string $configured): ?\OpenSSLAsymmetricKey
    {
        $configured = trim($configured);
        if ($configured === '') {
            return null;
        }

        $configured = str_replace(['\\n', '\r'], ["\n", ''], $configured);

        $pem = $configured;
        if (!str_contains($pem, 'BEGIN PUBLIC KEY')) {
            $pem = "-----BEGIN PUBLIC KEY-----\n"
                . chunk_split(preg_replace('/\s+/', '', $configured) ?? $configured, 64, "\n")
                . "-----END PUBLIC KEY-----";
        }

        $key = openssl_pkey_get_public($pem);

        return $key === false ? null : $key;
    }
}

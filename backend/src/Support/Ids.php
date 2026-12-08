<?php

declare(strict_types=1);

namespace NazriYab\Support;

final class Ids
{
    private const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

    /** Generates a Crockford-style base32 identifier (12 chars by default). */
    public static function publicId(int $length = 12): string
    {
        $id = '';
        $max = strlen(self::ALPHABET) - 1;

        for ($i = 0; $i < $length; $i++) {
            $id .= self::ALPHABET[random_int(0, $max)];
        }

        return $id;
    }

    public static function normalizePublicId(string $value): string
    {
        $value = strtoupper(trim($value));

        return preg_replace('/[^0-9A-HJKMNP-TV-Z]/', '', $value) ?? '';
    }
}

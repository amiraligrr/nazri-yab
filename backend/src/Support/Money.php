<?php

declare(strict_types=1);

namespace NazriYab\Support;

final class Money
{
    /** Formats Toman amounts with Persian-style thousands separators. */
    public static function toman(int|float $amount): string
    {
        return number_format((float) $amount, 0, '.', ',') . ' تومان';
    }

    /** Public JSON should never contain anything but a plain integer amount. */
    public static function amount(int|float $amount): int
    {
        return (int) round($amount);
    }
}

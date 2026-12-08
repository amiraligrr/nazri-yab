<?php

declare(strict_types=1);

namespace NazriYab\Support;

/**
 * Persian-aware normalisation used by the moderation engine.
 *
 * The goal is to defeat common evasion techniques (Arabic vs Persian letters,
 * ZWNJ, diacritics, punctuation, letter repetition, spaced-out letters) while
 * keeping word boundaries so that legitimate words are not matched by
 * accident.
 */
final class PersianText
{
    private const CHAR_MAP = [
        'ي' => 'ی', 'ى' => 'ی', 'ٹ' => 'ت', 'ك' => 'ک', 'ڪ' => 'ک',
        'ۀ' => 'ه', 'ة' => 'ه', 'أ' => 'ا', 'إ' => 'ا', 'آ' => 'ا', 'ٱ' => 'ا',
        'ؤ' => 'و', 'ئ' => 'ی', 'ٲ' => 'ا', 'ٳ' => 'ا',
        '۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4',
        '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9',
        '٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4',
        '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9',
        'ـ' => '', 'ٔ' => '', 'ء' => '',
        '，' => ',', '٫' => '.', '٬' => ',',
    ];

    public static function normalize(string $text): string
    {
        $text = trim($text);
        if ($text === '') {
            return '';
        }

        if (class_exists(\Normalizer::class)) {
            $normalized = \Normalizer::normalize($text, \Normalizer::FORM_C);
            if ($normalized !== false) {
                $text = $normalized;
            }
        }

        $text = strtr($text, self::CHAR_MAP);
        $text = self::stripInvisible($text);
        $text = mb_strtolower($text, 'UTF-8');
        $text = preg_replace('/[^\p{L}\p{N}]+/u', ' ', $text) ?? $text;
        $text = preg_replace('/\s+/u', ' ', trim($text)) ?? $text;

        return $text;
    }

    /**
     * Normalisation that preserves punctuation/URLs, used for regex rules.
     */
    public static function loose(string $text): string
    {
        if (class_exists(\Normalizer::class)) {
            $normalized = \Normalizer::normalize($text, \Normalizer::FORM_C);
            if ($normalized !== false) {
                $text = $normalized;
            }
        }

        $text = strtr($text, self::CHAR_MAP);
        $text = self::stripInvisible($text);
        $text = mb_strtolower($text, 'UTF-8');

        return preg_replace('/\s+/u', ' ', trim($text)) ?? $text;
    }

    /** @return array<int, string> */
    public static function tokens(string $normalized): array
    {
        if ($normalized === '') {
            return [];
        }

        $tokens = explode(' ', $normalized);
        $result = [];
        $run = [];

        foreach ($tokens as $token) {
            if (mb_strlen($token) === 1 && preg_match('/^\p{L}$/u', $token) === 1) {
                $run[] = $token;
                continue;
            }

            if (count($run) >= 3) {
                $result[] = implode('', $run);
            } else {
                array_push($result, ...$run);
            }
            $run = [];
            $result[] = $token;
        }

        if (count($run) >= 3) {
            $result[] = implode('', $run);
        } else {
            array_push($result, ...$run);
        }

        return $result;
    }

    /** Collapses 3+ repeated letters inside each token ("کییییر" → "کیر"). */
    public static function collapseRepeats(string $token): string
    {
        $collapsed = preg_replace('/(\p{L})\1{2,}/u', '$1', $token);

        return $collapsed ?? $token;
    }

    /**
     * @return array{tokens:array<int,string>,collapsed:array<int,string>,compact:string,collapsed_compact:string,loose:string}
     */
    public static function prepare(string $text): array
    {
        $normalized = self::normalize($text);
        $tokens = self::tokens($normalized);
        $collapsed = array_map(self::collapseRepeats(...), $tokens);

        return [
            'tokens'            => $tokens,
            'collapsed'         => $collapsed,
            'compact'           => implode('', $tokens),
            'collapsed_compact' => implode('', $collapsed),
            'loose'             => self::loose($text),
        ];
    }

    private static function stripInvisible(string $text): string
    {
        $patterns = [
            '/[\x{064B}-\x{065F}\x{0670}\x{06D6}-\x{06ED}]/u', // Arabic diacritics
            '/[\x{200B}-\x{200F}\x{202A}-\x{202E}\x{2060}\x{FEFF}\x{061C}]/u', // ZWNJ, bidi marks
        ];

        foreach ($patterns as $pattern) {
            $text = preg_replace($pattern, '', $text) ?? $text;
        }

        return $text;
    }
}

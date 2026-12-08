<?php

declare(strict_types=1);

namespace NazriYab\Services;

use NazriYab\Core\Db;
use NazriYab\Core\Log;
use NazriYab\Support\PersianText;

final class ModerationService
{
    /** @var array<int, array<string, mixed>>|null */
    private static ?array $rules = null;

    public static function reset(): void
    {
        self::$rules = null;
    }

    /** @return array<int, array<string, mixed>> */
    private static function rules(): array
    {
        if (self::$rules === null) {
            self::$rules = [];
            try {
                foreach (Db::all('SELECT id, type, term, severity, category FROM moderation_rules WHERE is_active = 1') as $rule) {
                    $rule['normalized'] = $rule['type'] === 'regex'
                        ? (string) $rule['term']
                        : PersianText::normalize((string) $rule['term']);
                    if ($rule['normalized'] === '') {
                        continue;
                    }
                    self::$rules[] = $rule;
                }
            } catch (\Throwable) {
                // If rules cannot be loaded, fail closed for writes by callers
                // deciding on enforcement; we return an empty rule set here and
                // the outage is visible in system logs.
                Log::warning('moderation', 'Could not load moderation rules.');
            }
        }

        return self::$rules;
    }

    /**
     * @return array{action:string,matches:array<int,array{id:int,severity:string,category:string}>,normalized:string}
     */
    public static function check(string $text): array
    {
        $result = ['action' => 'allowed', 'matches' => [], 'normalized' => PersianText::normalize($text)];

        if (!SettingService::bool('moderation_enabled', true) || trim($text) === '') {
            return $result;
        }

        $rules = self::rules();
        $allowWords = [];
        $allowPhrases = [];
        foreach ($rules as $rule) {
            if ($rule['type'] === 'allow') {
                if (str_contains($rule['normalized'], ' ')) {
                    $allowPhrases[] = $rule['normalized'];
                } else {
                    $allowWords[] = $rule['normalized'];
                }
            }
        }

        $normalized = $result['normalized'];
        foreach ($allowPhrases as $phrase) {
            $normalized = str_replace(' ' . $phrase . ' ', ' ', ' ' . $normalized . ' ');
        }
        $normalized = trim(preg_replace('/\s+/u', ' ', $normalized) ?? $normalized);

        $tokens = PersianText::tokens($normalized);
        if ($allowWords !== []) {
            $tokens = array_values(array_filter(
                $tokens,
                static fn (string $token): bool => !in_array($token, $allowWords, true)
            ));
        }

        $collapsed = array_map(static fn (string $token): string => PersianText::collapseRepeats($token), $tokens);
        $haystack = ' ' . implode(' ', $tokens) . ' ';
        $collapsedHaystack = ' ' . implode(' ', $collapsed) . ' ';
        $compact = implode('', $tokens);
        $collapsedCompact = implode('', $collapsed);
        $loose = PersianText::loose($text);
        $hasBlock = false;
        $hasReview = false;

        foreach ($rules as $rule) {
            if ($rule['type'] === 'allow') {
                continue;
            }

            $matched = false;
            $term = $rule['normalized'];

            if ($rule['type'] === 'regex') {
                $matched = @preg_match('~' . str_replace('~', '\\~', $term) . '~iu', $loose) === 1;
            } elseif ($rule['type'] === 'word' && !str_contains($term, ' ')) {
                $matched = in_array($term, $tokens, true) || in_array($term, $collapsed, true);
            } else {
                $termCollapsed = implode('', array_map(
                    static fn (string $part): string => PersianText::collapseRepeats($part),
                    explode(' ', $term)
                ));
                $matched = str_contains($haystack, ' ' . $term . ' ')
                    || str_contains($collapsedHaystack, ' ' . $term . ' ')
                    || (mb_strlen($termCollapsed) >= 4 && (
                        str_contains($compact, $termCollapsed)
                        || str_contains($collapsedCompact, $termCollapsed)
                    ));
            }

            if (!$matched) {
                continue;
            }

            $result['matches'][] = [
                'id'       => (int) $rule['id'],
                'severity' => (string) $rule['severity'],
                'category' => (string) $rule['category'],
            ];

            if ($rule['severity'] === 'block') {
                $hasBlock = true;
            } else {
                $hasReview = true;
            }
        }

        if ($hasBlock) {
            $result['action'] = 'blocked';
        } elseif ($hasReview) {
            $result['action'] = 'flagged';
        }

        return $result;
    }

    /**
     * Checks a set of fields, logs the outcome and returns aggregated data.
     *
     * @param array<string, string|null> $fields
     * @return array{action:string,fields:array<string,array{action:string,matches:array<int,array{id:int,severity:string,category:string}>,normalized:string}>,summary:string}
     */
    public static function checkFields(
        string $channel,
        array $fields,
        ?int $userId = null,
        ?int $adminId = null,
    ): array {
        $aggregate = 'allowed';
        $summary = [];
        $perField = [];

        foreach ($fields as $field => $value) {
            if ($value === null || trim($value) === '') {
                continue;
            }

            $check = self::check($value);
            $perField[$field] = $check;

            if ($check['action'] === 'blocked') {
                $aggregate = 'blocked';
            } elseif ($check['action'] === 'flagged' && $aggregate !== 'blocked') {
                $aggregate = 'flagged';
            }

            if ($check['action'] !== 'allowed') {
                $summary[] = $field;
            }
        }

        if ($summary !== []) {
            try {
                $matches = [];
                foreach ($perField as $field => $check) {
                    foreach ($check['matches'] as $match) {
                        $matches[] = ['field' => $field, 'rule' => $match['id'], 'severity' => $match['severity'], 'category' => $match['category']];
                    }
                }

                Db::insert(
                    'INSERT INTO moderation_logs (user_id, admin_id, channel, field, original_text, normalized_text, matched_rules, action, created_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())',
                    [
                        $userId,
                        $adminId,
                        mb_substr($channel, 0, 50),
                        mb_substr(implode(',', $summary), 0, 50),
                        mb_substr(implode("\n---\n", array_map(static fn ($v): string => (string) $v, array_filter($fields, static fn ($v): bool => $v !== null && trim($v) !== ''))), 0, 2000),
                        mb_substr((string) ($perField[array_key_first($perField)]['normalized'] ?? ''), 0, 2000),
                        json_encode($matches, JSON_UNESCAPED_UNICODE) ?: null,
                        $aggregate,
                    ]
                );
            } catch (\Throwable $exception) {
                Log::error('moderation', 'Failed to persist moderation log: ' . $exception->getMessage());
            }
        }

        return [
            'action'  => $aggregate,
            'fields'  => $perField,
            'summary' => implode(', ', $summary),
        ];
    }

    public const CONTENT_ERROR_MESSAGE = 'متن وارد‌شده با قوانین محتوایی نذری‌یاب سازگار نیست. لطفاً عبارت دیگری انتخاب کن.';
}

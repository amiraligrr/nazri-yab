<?php

declare(strict_types=1);

namespace NazriYab\Core;

final class Validator
{
    /**
     * @param array<string, mixed> $data
     * @param array<string, string> $rules
     * @param array<string, string> $labels
     * @return array<string, mixed>
     */
    public static function validate(array $data, array $rules, array $labels = []): array
    {
        $validated = [];
        $errors = [];

        foreach ($rules as $field => $ruleString) {
            $ruleList = explode('|', $ruleString);
            $label = $labels[$field] ?? $field;
            $value = $data[$field] ?? null;
            $isNullable = in_array('nullable', $ruleList, true);
            $isRequired = in_array('required', $ruleList, true);

            if (in_array('sometimes', $ruleList, true) && !array_key_exists($field, $data)) {
                continue;
            }

            if ($isRequired && ($value === null || $value === '' || (is_array($value) && $value === []))) {
                $errors[$field] = "«{$label}» الزامی است.";
                continue;
            }

            if (!$isRequired && ($value === null || $value === '')) {
                if (array_key_exists($field, $data)) {
                    $validated[$field] = null;
                }
                continue;
            }

            foreach ($ruleList as $rule) {
                if (in_array($rule, ['required', 'nullable', 'sometimes'], true)) {
                    continue;
                }

                [$name, $argument] = array_pad(explode(':', $rule, 2), 2, null);
                $error = self::apply($name, $argument, $value, $field, $label, $data);

                if ($error !== null) {
                    $errors[$field] = $error;
                    break;
                }
            }

            if (!isset($errors[$field])) {
                $validated[$field] = self::cast($value, $ruleList);
            }
        }

        if ($errors !== []) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'اطلاعات وارد شده معتبر نیست.', $errors);
        }

        return $validated;
    }

    /** @param array<string, mixed> $data */
    private static function apply(
        string $rule,
        ?string $argument,
        mixed $value,
        string $field,
        string $label,
        array $data,
    ): ?string {
        switch ($rule) {
            case 'string':
                return is_string($value) ? null : "«{$label}» باید متنی باشد.";

            case 'integer':
                return filter_var($value, FILTER_VALIDATE_INT) !== false ? null : "«{$label}» باید عدد صحیح باشد.";

            case 'numeric':
                return is_numeric($value) ? null : "«{$label}» باید عدد باشد.";

            case 'boolean':
                return filter_var($value, FILTER_VALIDATE_BOOL, FILTER_NULL_ON_FAILURE) !== null
                    ? null
                    : "«{$label}» باید درست یا نادرست باشد.";

            case 'array':
                return is_array($value) ? null : "«{$label}» باید فهرست باشد.";

            case 'min':
                $min = (int) $argument;
                if (is_string($value)) {
                    return mb_strlen($value) >= $min ? null : "«{$label}» باید حداقل {$min} کاراکتر باشد.";
                }

                return is_numeric($value) && (float) $value >= $min ? null : "«{$label}» باید حداقل {$min} باشد.";

            case 'max':
                $max = (int) $argument;
                if (is_string($value)) {
                    return mb_strlen($value) <= $max ? null : "«{$label}» نباید بیشتر از {$max} کاراکتر باشد.";
                }

                return is_numeric($value) && (float) $value <= $max ? null : "«{$label}» نباید بیشتر از {$max} باشد.";

            case 'between':
                [$min, $max] = array_map('intval', explode(',', (string) $argument) + [0, 0]);
                if (!is_numeric($value) || (int) $value < $min || (int) $value > $max) {
                    return "«{$label}» باید بین {$min} و {$max} باشد.";
                }

                return null;

            case 'in':
                $options = array_map('trim', explode(',', (string) $argument));
                return in_array((string) $value, $options, true)
                    ? null
                    : "«{$label}» انتخاب معتبری نیست.";

            case 'date_format':
                $date = \DateTimeImmutable::createFromFormat('!' . $argument, (string) $value);
                $errors = \DateTimeImmutable::getLastErrors();
                $isValid = $date !== false && ($errors === false || ($errors['warning_count'] === 0 && $errors['error_count'] === 0));

                return $isValid ? null : "«{$label}» قالب درستی ندارد.";

            case 'phone':
                $digits = preg_replace('/[^0-9]/', '', self::toLatinDigits((string) $value)) ?? '';
                $digits = preg_replace('/^(?:0098|98)/', '0', $digits) ?? $digits;
                return preg_match('/^09[0-9]{9}$/', $digits) === 1
                    ? null
                    : 'شماره موبایل معتبر نیست. قالب درست: 09XXXXXXXXX';

            case 'url':
                return filter_var($value, FILTER_VALIDATE_URL) !== false
                    ? null
                    : "«{$label}» باید یک نشانی اینترنتی معتبر باشد.";

            case 'regex':
                $pattern = (string) $argument;
                $result = @preg_match($pattern, (string) $value);
                if ($result === false) {
                    return "«{$label}» معتبر نیست.";
                }

                return $result === 1 ? null : "«{$label}» قالب معتبری ندارد.";

            case 'exists':
                [$table, $column] = array_pad(explode(',', (string) $argument), 2, 'id');
                if (!preg_match('/^[a-z_][a-z0-9_]*$/', $table) || !preg_match('/^[a-z_][a-z0-9_]*$/', $column)) {
                    return "«{$label}» معتبر نیست.";
                }
                $exists = Db::value("SELECT 1 FROM {$table} WHERE {$column} = ? LIMIT 1", [$value]);

                return $exists !== null ? null : "«{$label}» انتخاب معتبری نیست.";

            case 'unique':
                [$table, $column] = array_pad(explode(',', (string) $argument), 2, 'id');
                if (!preg_match('/^[a-z_][a-z0-9_]*$/', $table) || !preg_match('/^[a-z_][a-z0-9_]*$/', $column)) {
                    return "«{$label}» معتبر نیست.";
                }
                $exists = Db::value("SELECT 1 FROM {$table} WHERE {$column} = ? LIMIT 1", [$value]);

                return $exists === null ? null : "«{$label}» قبلاً ثبت شده است.";

            case 'lat':
                return is_numeric($value) && (float) $value >= -90 && (float) $value <= 90
                    ? null
                    : "«{$label}» معتبر نیست.";

            case 'lng':
                return is_numeric($value) && (float) $value >= -180 && (float) $value <= 180
                    ? null
                    : "«{$label}» معتبر نیست.";

            default:
                // Unknown rules are a programming error, not user input.
                throw new \RuntimeException("Unknown validation rule: {$rule}");
        }
    }

    /**
     * @param array<int, string> $ruleList
     */
    private static function cast(mixed $value, array $ruleList): mixed
    {
        if (in_array('integer', $ruleList, true)) {
            return (int) $value;
        }

        if (in_array('numeric', $ruleList, true) && is_numeric($value)) {
            return (float) $value;
        }

        if (in_array('boolean', $ruleList, true)) {
            return filter_var($value, FILTER_VALIDATE_BOOL);
        }

        if (in_array('string', $ruleList, true) && is_scalar($value)) {
            return trim((string) $value);
        }

        return $value;
    }

    public static function toLatinDigits(string $value): string
    {
        return strtr($value, [
            '۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4',
            '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9',
            '٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4',
            '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9',
        ]);
    }
}

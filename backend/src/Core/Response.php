<?php

declare(strict_types=1);

namespace NazriYab\Core;

final class Response
{
    /**
     * @param array<string, string> $headers
     */
    public function __construct(
        public int $status = 200,
        public array $headers = [],
        public string $body = '',
    ) {
    }

    public static function ok(mixed $data = null, ?array $meta = null, int $status = 200): self
    {
        $payload = ['success' => true, 'data' => $data];
        if ($meta !== null) {
            $payload['meta'] = $meta;
        }

        return self::json($payload, $status);
    }

    /**
     * @param array<string, string> $fields
     */
    public static function error(
        string $code,
        string $message,
        int $status = 400,
        ?array $fields = null,
        ?string $hint = null,
    ): self {
        $error = ['code' => $code, 'message' => $message];
        if ($fields !== null && $fields !== []) {
            $error['fields'] = $fields;
        }
        if ($hint !== null) {
            $error['hint'] = $hint;
        }

        return self::json(['success' => false, 'error' => $error], $status);
    }

    /** @param array<string, mixed> $payload */
    public static function json(array $payload, int $status = 200): self
    {
        $body = json_encode(
            $payload,
            JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE
        );

        return new self($status, ['Content-Type' => 'application/json; charset=utf-8'], $body === false ? '{}' : $body);
    }

    public static function noContent(): self
    {
        return new self(204);
    }

    public static function xml(string $body, int $status = 200): self
    {
        return new self($status, ['Content-Type' => 'application/xml; charset=utf-8'], $body);
    }

    /**
     * @param array<int, array<int, mixed>> $rows
     */
    public static function csv(string $filename, array $headers, array $rows): self
    {
        $stream = fopen('php://temp', 'r+');
        if ($stream === false) {
            return self::error('CSV_FAILED', 'ساخت فایل خروجی ممکن نشد.', 500);
        }

        fprintf($stream, "%c%c%c", 0xEF, 0xBB, 0xBF);
        fputcsv($stream, $headers);
        foreach ($rows as $row) {
            fputcsv($stream, $row);
        }
        rewind($stream);
        $content = (string) stream_get_contents($stream);
        fclose($stream);

        $safeName = preg_replace('/[^A-Za-z0-9._-]/', '-', $filename) ?: 'export.csv';

        return new self(200, [
            'Content-Type'        => 'text/csv; charset=utf-8',
            'Content-Disposition' => 'attachment; filename="' . $safeName . '"',
            'Cache-Control'       => 'private, no-store',
        ], $content);
    }

    /** @param array<string, string> $headers */
    public function withHeader(string $name, string $value): self
    {
        $this->headers[$name] = $value;

        return $this;
    }

    public function send(): void
    {
        http_response_code($this->status);

        foreach ($this->headers as $name => $value) {
            header($name . ': ' . $value);
        }

        if ($this->body !== '') {
            echo $this->body;
        }
    }
}

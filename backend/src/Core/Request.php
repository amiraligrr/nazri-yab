<?php

declare(strict_types=1);

namespace NazriYab\Core;

final class Request
{
    /** @var array<string, string> */
    public array $params = [];

    /** @var array<string, mixed>|null */
    public ?array $user = null;

    /** @var array<string, mixed>|null */
    public ?array $session = null;

    /** @var array<string, mixed>|null */
    public ?array $admin = null;

    /** @var array<string, mixed>|null */
    public ?array $adminSession = null;

    /**
     * @param array<string, mixed> $query
     * @param array<string, mixed> $body
     * @param array<string, string> $headers
     * @param array<string, mixed> $files
     */
    public function __construct(
        public readonly string $method,
        public readonly string $path,
        public readonly array $query,
        private readonly array $body,
        public readonly array $headers,
        public readonly array $files,
        public readonly ?string $ip,
        public readonly ?string $userAgent,
    ) {
    }

    public static function capture(): self
    {
        $method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
        $path = (string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
        $path = '/' . trim(rawurldecode($path), '/');

        $headers = [];
        foreach (self::readHeaders() as $name => $value) {
            $headers[strtolower($name)] = $value;
        }

        $contentType = strtolower($headers['content-type'] ?? '');
        $body = [];

        if (str_contains($contentType, 'application/json')) {
            $raw = file_get_contents('php://input') ?: '';
            if ($raw !== '') {
                $decoded = json_decode($raw, true);
                if (!is_array($decoded)) {
                    throw new HttpException(400, 'INVALID_JSON', 'بدنه درخواست باید JSON معتبر باشد.');
                }
                $body = $decoded;
            }
        } elseif (!empty($_POST)) {
            $body = $_POST;
        }

        return new self(
            method: $method,
            path: $path === '/' ? '/' : rtrim($path, '/'),
            query: $_GET,
            body: $body,
            headers: $headers,
            files: $_FILES,
            ip: isset($_SERVER['REMOTE_ADDR']) ? (string) $_SERVER['REMOTE_ADDR'] : null,
            userAgent: isset($_SERVER['HTTP_USER_AGENT']) ? mb_substr((string) $_SERVER['HTTP_USER_AGENT'], 0, 255) : null,
        );
    }

    /** @return array<string, string> */
    private static function readHeaders(): array
    {
        if (function_exists('getallheaders')) {
            $headers = getallheaders();
            if (is_array($headers)) {
                return $headers;
            }
        }

        $headers = [];
        foreach ($_SERVER as $key => $value) {
            if (str_starts_with($key, 'HTTP_')) {
                $name = str_replace('_', '-', substr($key, 5));
                $headers[$name] = (string) $value;
            }
        }

        return $headers;
    }

    public function input(string $key, mixed $default = null): mixed
    {
        if (array_key_exists($key, $this->body)) {
            return $this->body[$key];
        }

        return $this->query[$key] ?? $default;
    }

    public function has(string $key): bool
    {
        return array_key_exists($key, $this->body) || array_key_exists($key, $this->query);
    }

    public function string(string $key, ?string $default = null): ?string
    {
        $value = $this->input($key, $default);

        return $value === null ? null : (is_scalar($value) ? trim((string) $value) : null);
    }

    public function int(string $key, ?int $default = null): ?int
    {
        $value = $this->input($key);

        if ($value === null || $value === '') {
            return $default;
        }

        return filter_var($value, FILTER_VALIDATE_INT) !== false ? (int) $value : $default;
    }

    public function bool(string $key, bool $default = false): bool
    {
        $value = $this->input($key);

        if ($value === null) {
            return $default;
        }

        return filter_var($value, FILTER_VALIDATE_BOOL);
    }

    /** @return array<string, mixed> */
    public function body(): array
    {
        return $this->body;
    }

    /** @return array<string, mixed> */
    public function all(): array
    {
        return array_merge($this->query, $this->body);
    }

    public function header(string $name): ?string
    {
        $value = $this->headers[strtolower($name)] ?? null;

        return $value === null || $value === '' ? null : $value;
    }

    public function bearerToken(): ?string
    {
        // Some shared hosts (cPanel/PHP-FPM) strip the standard Authorization
        // header before PHP sees it. A custom header is accepted as fallback.
        $header = $this->header('authorization');
        if ($header === null) {
            $custom = $this->header('x-auth-token');
            return $custom !== null && $custom !== '' ? trim($custom) : null;
        }

        if (preg_match('/^Bearer\s+(.+)$/i', $header, $matches) !== 1) {
            return null;
        }

        return trim($matches[1]);
    }

    public function idempotencyKey(): ?string
    {
        $key = $this->header('idempotency-key');
        if ($key === null || strlen($key) < 8 || strlen($key) > 100) {
            return null;
        }

        return $key;
    }

    public function ipHash(): ?string
    {
        if ($this->ip === null) {
            return null;
        }

        return hash_hmac('sha256', $this->ip, (string) Config::get('app_key', 'nazriyab'));
    }

    /** @return array<string, mixed> */
    public function file(string $key): ?array
    {
        $file = $this->files[$key] ?? null;

        return is_array($file) && isset($file['error']) ? $file : null;
    }
}

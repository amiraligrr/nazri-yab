<?php

declare(strict_types=1);

namespace NazriYab\Core;

final class Router
{
    /** @var array<int, array{method:string,path:string,regex:string,handler:callable|array,middleware:array}> */
    private array $routes = [];

    /** @param callable|array{0:class-string,1:string} $handler */
    public function add(string $method, string $path, callable|array $handler, array $middleware = []): void
    {
        $this->routes[] = [
            'method'     => strtoupper($method),
            'path'       => $path,
            'regex'      => $this->compile($path),
            'handler'    => $handler,
            'middleware' => $middleware,
        ];
    }

    /** @param callable|array{0:class-string,1:string} $handler */
    public function get(string $path, callable|array $handler, array $middleware = []): void
    {
        $this->add('GET', $path, $handler, $middleware);
    }

    /** @param callable|array{0:class-string,1:string} $handler */
    public function post(string $path, callable|array $handler, array $middleware = []): void
    {
        $this->add('POST', $path, $handler, $middleware);
    }

    /** @param callable|array{0:class-string,1:string} $handler */
    public function patch(string $path, callable|array $handler, array $middleware = []): void
    {
        $this->add('PATCH', $path, $handler, $middleware);
    }

    /** @param callable|array{0:class-string,1:string} $handler */
    public function put(string $path, callable|array $handler, array $middleware = []): void
    {
        $this->add('PUT', $path, $handler, $middleware);
    }

    /** @param callable|array{0:class-string,1:string} $handler */
    public function delete(string $path, callable|array $handler, array $middleware = []): void
    {
        $this->add('DELETE', $path, $handler, $middleware);
    }

    public function dispatch(Request $request): Response
    {
        $path = $request->path;
        if ($path === '/api/v1') {
            $path = '/';
        } elseif (str_starts_with($path, '/api/v1/')) {
            $path = substr($path, 7);
        }

        $allowed = [];

        foreach ($this->routes as $route) {
            if (preg_match($route['regex'], $path, $matches) !== 1) {
                continue;
            }

            $allowed[$route['method']] = true;
            if ($route['method'] !== $request->method) {
                continue;
            }

            $request->params = array_filter(
                $matches,
                static fn (string|int $key): bool => is_string($key),
                ARRAY_FILTER_USE_KEY
            );

            $core = function (Request $req) use ($route): Response {
                $result = call_user_func($route['handler'], $req);
                if (!$result instanceof Response) {
                    throw new \RuntimeException('Route handler must return a Response instance.');
                }

                return $result;
            };

            $middleware = array_reverse($route['middleware']);
            foreach ($middleware as $definition) {
                $instance = $this->makeMiddleware($definition);
                $next = $core;
                $core = static fn (Request $req): Response => $instance->handle($req, $next);
            }

            return $core($request);
        }

        if ($allowed !== []) {
            throw new HttpException(405, 'METHOD_NOT_ALLOWED', 'این متد برای این مسیر مجاز نیست.');
        }

        throw new HttpException(404, 'NOT_FOUND', 'مسیر مورد نظر پیدا نشد.');
    }

    private function compile(string $path): string
    {
        $path = '/' . trim($path, '/');
        if ($path === '/') {
            return '#^/?$#u';
        }

        $regex = '#^';
        foreach (explode('/', trim($path, '/')) as $segment) {
            if (preg_match('/^\{([a-zA-Z_][a-zA-Z0-9_]*)\}$/', $segment, $match) === 1) {
                $regex .= '/(?P<' . $match[1] . '>[^/]+)';
            } else {
                $regex .= '/' . preg_quote($segment, '#');
            }
        }
        $regex .= '/?$#u';

        return $regex;
    }

    private function makeMiddleware(mixed $definition): Middleware
    {
        if ($definition instanceof Middleware) {
            return $definition;
        }

        if (is_string($definition) && class_exists($definition)) {
            $instance = new $definition();
            if ($instance instanceof Middleware) {
                return $instance;
            }
        }

        if (is_array($definition) && isset($definition[0]) && is_string($definition[0])) {
            $class = $definition[0];
            $args = $definition[1] ?? [];
            $instance = new $class(...(array) $args);
            if ($instance instanceof Middleware) {
                return $instance;
            }
        }

        throw new \RuntimeException('Invalid middleware definition.');
    }
}

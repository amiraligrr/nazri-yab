<?php

declare(strict_types=1);

namespace NazriYab\Middleware;

use NazriYab\Core\HttpException;
use NazriYab\Core\Middleware;
use NazriYab\Core\Request;
use NazriYab\Core\Response;
use NazriYab\Services\AuthService;

final class OptionalAuthMiddleware implements Middleware
{
    public function handle(Request $request, callable $next): Response
    {
        $token = $request->bearerToken();
        if ($token !== null) {
            try {
                $result = AuthService::authenticate($token);
                $request->user = $result['user'];
                $request->session = $result['session'];
            } catch (HttpException) {
                // Public routes stay public with an invalid/expired token.
            }
        }

        return $next($request);
    }
}

<?php

declare(strict_types=1);

namespace NazriYab\Middleware;

use NazriYab\Core\HttpException;
use NazriYab\Core\Middleware;
use NazriYab\Core\Request;
use NazriYab\Core\Response;
use NazriYab\Services\AuthService;

final class AuthMiddleware implements Middleware
{
    public function handle(Request $request, callable $next): Response
    {
        $token = $request->bearerToken();
        if ($token === null) {
            throw new HttpException(401, 'UNAUTHENTICATED', 'برای این کار باید وارد حساب خود شوید.');
        }

        $result = AuthService::authenticate($token);
        $request->user = $result['user'];
        $request->session = $result['session'];

        return $next($request);
    }
}

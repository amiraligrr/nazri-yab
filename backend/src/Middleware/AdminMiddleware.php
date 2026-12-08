<?php

declare(strict_types=1);

namespace NazriYab\Middleware;

use NazriYab\Core\HttpException;
use NazriYab\Core\Middleware;
use NazriYab\Core\Request;
use NazriYab\Core\Response;
use NazriYab\Services\AdminAuthService;

final class AdminMiddleware implements Middleware
{
    public function handle(Request $request, callable $next): Response
    {
        $token = $request->bearerToken();
        if ($token === null) {
            throw new HttpException(401, 'UNAUTHENTICATED', 'ابتدا وارد پنل مدیریت شوید.');
        }

        $result = AdminAuthService::authenticate($token);
        $request->admin = $result['admin'];
        $request->adminSession = $result['session'];

        return $next($request);
    }
}

<?php

declare(strict_types=1);

namespace NazriYab\Controllers\Admin;

use NazriYab\Core\Request;
use NazriYab\Core\Response;
use NazriYab\Core\Validator;
use NazriYab\Services\AdminAuthService;

final class AdminAuthController
{
    public static function login(Request $request): Response
    {
        $data = Validator::validate($request->body(), [
            'username' => 'required|string|min:3|max:60',
            'password' => 'required|string|min:6|max:200',
        ], [
            'username' => 'نام کاربری',
            'password' => 'رمز عبور',
        ]);

        return Response::ok(AdminAuthService::login($data['username'], $data['password'], $request));
    }

    public static function me(Request $request): Response
    {
        return Response::ok(['admin' => $request->admin, 'session' => $request->adminSession]);
    }

    public static function logout(Request $request): Response
    {
        $token = $request->bearerToken();
        if ($token !== null) {
            AdminAuthService::revoke($token);
        }

        return Response::ok(['logged_out' => true]);
    }
}

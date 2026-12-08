<?php

declare(strict_types=1);

namespace NazriYab\Controllers;

use NazriYab\Core\HttpException;
use NazriYab\Core\Request;
use NazriYab\Core\Response;
use NazriYab\Core\Validator;
use NazriYab\Services\SupportService;

final class SupportController
{
    public static function store(Request $request): Response
    {
        $data = Validator::validate($request->body(), [
            'name'    => 'nullable|string|min:2|max:80',
            'subject' => 'required|string|min:3|max:120',
            'message' => 'required|string|min:10|max:4000',
        ], [
            'name'    => 'نام',
            'subject' => 'موضوع',
            'message' => 'پیام',
        ]);

        if ($request->user === null && ($data['name'] ?? null) === null) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'برای ارسال پیام بدون حساب، نام خود را وارد کنید.', [
                'name' => 'نام الزامی است.',
            ]);
        }

        return Response::ok(SupportService::create(
            (string) $data['subject'],
            (string) $data['message'],
            $data['name'] ?? null,
            $request->user,
            $request
        ), null, 201);
    }

    public static function index(Request $request): Response
    {
        $result = SupportService::listForUser((int) $request->user['id'], $request);

        return Response::ok($result['items'], $result['meta']);
    }

    public static function show(Request $request): Response
    {
        return Response::ok(SupportService::findForUser(
            (string) ($request->params['public_id'] ?? ''),
            (int) $request->user['id']
        ));
    }
}

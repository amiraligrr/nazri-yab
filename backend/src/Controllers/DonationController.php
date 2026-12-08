<?php

declare(strict_types=1);

namespace NazriYab\Controllers;

use NazriYab\Core\Request;
use NazriYab\Core\Response;
use NazriYab\Core\Validator;
use NazriYab\Services\DonationService;

final class DonationController
{
    public static function verify(Request $request): Response
    {
        $data = Validator::validate($request->body(), [
            'product_id'    => 'required|string|max:100',
            'purchase_token'=> 'required|string|max:2000',
            'original_json' => 'required|string|max:20000',
            'signature'     => 'required|string|max:4000',
            'show_name'     => 'nullable|boolean',
            'show_amount'   => 'nullable|boolean',
            'display_name'  => 'nullable|string|max:60',
        ], [
            'product_id'     => 'محصول',
            'purchase_token' => 'شناسه خرید',
            'original_json'  => 'اطلاعات خرید',
            'signature'      => 'امضای خرید',
            'display_name'   => 'نام نمایشی',
        ]);

        return Response::ok(DonationService::verifyPurchase($data, $request->user, $request));
    }

    public static function index(Request $request): Response
    {
        return Response::ok(DonationService::listForUser((int) $request->user['id'], $request));
    }

    public static function show(Request $request): Response
    {
        return Response::ok(DonationService::findForUser(
            (string) ($request->params['public_id'] ?? ''),
            (int) $request->user['id']
        ));
    }
}

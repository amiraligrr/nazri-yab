<?php

declare(strict_types=1);

namespace NazriYab\Controllers\Admin;

use NazriYab\Core\Request;
use NazriYab\Core\Response;
use NazriYab\Services\PaymentStatusService;

final class AdminPaymentController
{
    public static function status(Request $request): Response
    {
        return Response::ok(PaymentStatusService::status());
    }
}

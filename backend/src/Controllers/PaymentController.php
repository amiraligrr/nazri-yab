<?php

declare(strict_types=1);

namespace NazriYab\Controllers;

use NazriYab\Core\Request;
use NazriYab\Core\Response;
use NazriYab\Services\PaymentStatusService;

final class PaymentController
{
    public static function status(Request $request): Response
    {
        $status = PaymentStatusService::status();

        // Public status never exposes credentials or key material.
        return Response::ok([
            'myket' => [
                'enabled'  => $status['myket']['enabled'],
                'ready'    => $status['myket']['ready'],
                'products' => $status['myket']['products'],
            ],
            'bazaar' => [
                'enabled'  => $status['bazaar']['enabled'],
                'ready'    => $status['bazaar']['ready'],
                'products' => $status['bazaar']['products'],
            ],
        ]);
    }
}

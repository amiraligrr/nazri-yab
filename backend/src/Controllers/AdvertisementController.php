<?php

declare(strict_types=1);

namespace NazriYab\Controllers;

use NazriYab\Core\HttpException;
use NazriYab\Core\Request;
use NazriYab\Core\Response;
use NazriYab\Services\AdvertisementService;
use NazriYab\Services\UploadService;

final class AdvertisementController
{
    public static function index(Request $request): Response
    {
        $placement = (string) $request->input('placement', 'web_home');

        return Response::ok(AdvertisementService::active($placement, (int) $request->input('limit', 3)));
    }

    public static function impression(Request $request): Response
    {
        AdvertisementService::track((int) ($request->params['id'] ?? 0), 'impression', $request);

        return Response::ok(['tracked' => true]);
    }

    public static function click(Request $request): Response
    {
        AdvertisementService::track((int) ($request->params['id'] ?? 0), 'click', $request);

        return Response::ok(['tracked' => true]);
    }

    public static function image(Request $request): Response
    {
        $adId = (int) ($request->params['id'] ?? 0);
        $path = AdvertisementService::imagePath($adId);
        if ($path === null) {
            throw new HttpException(404, 'AD_NOT_FOUND', 'تصویر تبلیغ پیدا نشد.');
        }

        $absolute = UploadService::absolutePath($path);
        if ($absolute === null) {
            throw new HttpException(404, 'AD_NOT_FOUND', 'تصویر تبلیغ پیدا نشد.');
        }

        UploadService::serve($absolute);

        return Response::noContent();
    }
}

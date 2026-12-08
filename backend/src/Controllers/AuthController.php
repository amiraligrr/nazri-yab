<?php

declare(strict_types=1);

namespace NazriYab\Controllers;

use NazriYab\Core\Db;
use NazriYab\Core\HttpException;
use NazriYab\Core\Log;
use NazriYab\Core\Request;
use NazriYab\Core\Response;
use NazriYab\Core\Validator;
use NazriYab\Services\AuthService;
use NazriYab\Services\DonationService;
use NazriYab\Services\ModerationService;
use NazriYab\Services\ReportService;

final class AuthController
{
    public static function register(Request $request): Response
    {
        $data = Validator::validate($request->body(), [
            'first_name'      => 'required|string|min:2|max:60',
            'last_name'       => 'required|string|min:2|max:60',
            'age'             => 'required|integer|between:10,100',
            'phone'           => 'required|phone',
            'province_id'     => 'required|integer|exists:provinces,id',
            'city_id'         => 'required|integer|exists:cities,id',
            'terms_accepted'  => 'required|boolean',
            'privacy_accepted'=> 'required|boolean',
            'platform'        => 'nullable|string|in:android,web',
            'device_label'    => 'nullable|string|max:120',
            'app_version'     => 'nullable|string|max:20',
        ], [
            'first_name' => 'نام',
            'last_name'  => 'نام خانوادگی',
            'age'        => 'سن',
            'phone'      => 'شماره موبایل',
            'province_id'=> 'استان',
            'city_id'    => 'شهر',
        ]);

        $result = AuthService::register($data, $request);

        return Response::ok([
            'user'       => $result['user'],
            'token'      => $result['token'],
            'expires_at' => $result['expires_at'],
            'notices'    => [
                'phone_verified' => false,
                'message'        => 'تأیید پیامکی فعلاً فعال نیست؛ شماره موبایل برای ارتباطات احتمالی دریافت می‌شود. در صورت از دست رفتن نشست، بازیابی خودکار حساب ممکن نیست.',
            ],
        ], null, 201);
    }

    public static function me(Request $request): Response
    {
        $sessions = AuthService::sessions((int) $request->user['id']);
        $counts = ReportService::ownerCounts((int) $request->user['id']);
        $donationsTotal = (int) Db::value(
            "SELECT COALESCE(SUM(amount_toman), 0) FROM donations WHERE user_id = ? AND status = 'verified'",
            [$request->user['id']]
        );

        return Response::ok([
            'user' => $request->user,
            'summary' => [
                'reports'        => $counts,
                'donations_total_toman' => $donationsTotal,
                'active_sessions'=> count($sessions),
            ],
            'sessions' => $sessions,
        ]);
    }

    public static function update(Request $request): Response
    {
        $data = Validator::validate($request->body(), [
            'first_name'  => 'sometimes|string|min:2|max:60',
            'last_name'   => 'sometimes|string|min:2|max:60',
            'age'         => 'sometimes|integer|between:10,100',
            'province_id' => 'sometimes|integer|exists:provinces,id',
            'city_id'     => 'sometimes|integer|exists:cities,id',
        ], [
            'first_name' => 'نام',
            'last_name'  => 'نام خانوادگی',
            'age'        => 'سن',
            'province_id'=> 'استان',
            'city_id'    => 'شهر',
        ]);

        $userId = (int) $request->user['id'];
        $current = Db::one('SELECT * FROM users WHERE id = ?', [$userId]);
        if ($current === null) {
            throw new HttpException(404, 'USER_NOT_FOUND', 'کاربر پیدا نشد.');
        }

        $merged = array_merge($current, $data);

        if (isset($data['city_id']) || isset($data['province_id'])) {
            $city = Db::one('SELECT province_id FROM cities WHERE id = ? AND is_active = 1', [$merged['city_id']]);
            if ($city === null || (int) $city['province_id'] !== (int) $merged['province_id']) {
                throw new HttpException(422, 'VALIDATION_ERROR', 'اطلاعات وارد شده معتبر نیست.', [
                    'city_id' => 'شهر انتخاب‌شده با استان هم‌خوانی ندارد.',
                ]);
            }
        }

        $moderation = ModerationService::checkFields('profile', [
            'first_name' => $data['first_name'] ?? null,
            'last_name'  => $data['last_name'] ?? null,
        ], $userId);
        if ($moderation['action'] === 'blocked') {
            throw new HttpException(422, 'CONTENT_NOT_ALLOWED', ModerationService::CONTENT_ERROR_MESSAGE);
        }

        $fields = [];
        $params = [];
        foreach (['first_name', 'last_name', 'age', 'province_id', 'city_id'] as $field) {
            if (array_key_exists($field, $data)) {
                $fields[] = "{$field} = ?";
                $params[] = $data[$field];
            }
        }

        if ($fields !== []) {
            $fields[] = 'updated_at = NOW()';
            $params[] = $userId;
            Db::run('UPDATE users SET ' . implode(', ', $fields) . ' WHERE id = ?', $params);
        }

        return Response::ok(['user' => AuthService::findUser($userId)]);
    }

    public static function deleteAccount(Request $request): Response
    {
        $confirmation = $request->string('confirmation');
        if ($confirmation !== 'DELETE') {
            throw new HttpException(422, 'CONFIRMATION_REQUIRED', 'برای حذف حساب، عبارت DELETE را ارسال کنید.');
        }

        $userId = (int) $request->user['id'];
        Db::transaction(static function () use ($userId): void {
            Db::run('UPDATE users SET deleted_at = NOW(), status = "blocked" WHERE id = ?', [$userId]);
            Db::run('UPDATE user_sessions SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL', [$userId]);
        });

        Log::info('auth', 'User deleted account.', ['user_id' => $userId]);

        return Response::ok([
            'deleted' => true,
            'message' => 'حساب شما غیرفعال شد. سوابق گزارش‌ها برای بررسی‌های قانونی نگهداری می‌شود. برای حذف کامل اطلاعات با پشتیبانی تماس بگیرید.',
        ]);
    }

    public static function logout(Request $request): Response
    {
        $token = $request->bearerToken();
        if ($token !== null) {
            AuthService::revokeCurrent($token);
        }

        return Response::ok(['logged_out' => true]);
    }

    public static function sessions(Request $request): Response
    {
        $sessions = AuthService::sessions((int) $request->user['id']);
        $currentId = (int) ($request->session['id'] ?? 0);

        return Response::ok(array_map(static function (array $session) use ($currentId): array {
            $session['current'] = (int) $session['id'] === $currentId;

            return $session;
        }, $sessions));
    }

    public static function revokeSession(Request $request): Response
    {
        $sessionId = (int) ($request->params['id'] ?? 0);
        $revoked = AuthService::revokeSession((int) $request->user['id'], $sessionId);

        if (!$revoked) {
            throw new HttpException(404, 'SESSION_NOT_FOUND', 'نشست پیدا نشد.');
        }

        return Response::ok(['revoked' => true]);
    }

    public static function myDonations(Request $request): Response
    {
        return Response::ok(DonationService::listForUser((int) $request->user['id'], $request));
    }
}

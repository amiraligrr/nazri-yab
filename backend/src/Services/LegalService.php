<?php

declare(strict_types=1);

namespace NazriYab\Services;

use NazriYab\Core\Db;
use NazriYab\Core\HttpException;

final class LegalService
{
    /** @return array<string, mixed> */
    public static function active(string $type): array
    {
        if (!in_array($type, ['terms', 'privacy'], true)) {
            throw new HttpException(404, 'LEGAL_NOT_FOUND', 'متن مورد نظر پیدا نشد.');
        }

        $document = Db::one(
            'SELECT type, version, title, body_md, created_at FROM legal_documents
             WHERE type = ? AND is_active = 1 ORDER BY id DESC LIMIT 1',
            [$type]
        );

        if ($document === null) {
            throw new HttpException(404, 'LEGAL_NOT_FOUND', 'متن مورد نظر منتشر نشده است.');
        }

        return [
            'type'       => $document['type'],
            'version'    => $document['version'],
            'title'      => $document['title'],
            'body_md'    => $document['body_md'],
            'updated_at' => $document['created_at'],
        ];
    }

    /** @return array<string, mixed> */
    public static function publish(string $type, string $title, string $body, int $adminId): array
    {
        if (!in_array($type, ['terms', 'privacy'], true)) {
            throw new HttpException(422, 'INVALID_TYPE', 'نوع متن معتبر نیست.');
        }

        if (trim($body) === '' || mb_strlen($body) < 100) {
            throw new HttpException(422, 'VALIDATION_ERROR', 'متن باید کامل باشد.');
        }

        $latest = (string) (Db::value(
            'SELECT version FROM legal_documents WHERE type = ? ORDER BY id DESC LIMIT 1',
            [$type]
        ) ?? '1.0');

        [$major, $minor] = array_pad(explode('.', $latest), 2, '0');
        $version = (int) $major . '.' . ((int) $minor + 1);

        Db::transaction(static function () use ($type, $title, $body, $version, $adminId): void {
            Db::run('UPDATE legal_documents SET is_active = 0 WHERE type = ?', [$type]);
            Db::insert(
                'INSERT INTO legal_documents (type, version, title, body_md, is_active, created_by, created_at)
                 VALUES (?, ?, ?, ?, 1, ?, NOW())',
                [$type, $version, mb_substr($title, 0, 150), $body, $adminId]
            );
            SettingService::set('legal_current_' . $type, $version, $adminId);
        });

        return self::active($type);
    }
}

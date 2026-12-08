<?php

declare(strict_types=1);

namespace NazriYab\Services;

use NazriYab\Core\Config;
use NazriYab\Core\HttpException;
use NazriYab\Core\Log;

final class UploadService
{
    private const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
    private const MAX_EDGE = 1600;
    private const THUMB_EDGE = 480;

    /**
     * @param array<string, mixed> $file
     * @return array{path:string,thumb_path:string,mime:string,size_bytes:int,width:int,height:int}
     */
    public static function storeReportImage(array $file, int $reportId): array
    {
        return self::storeImage($file, 'reports/' . date('Y/m'), 1600, 480);
    }

    /**
     * @param array<string, mixed> $file
     * @return array{path:string,thumb_path:string,mime:string,size_bytes:int,width:int,height:int}
     */
    public static function storeAdImage(array $file): array
    {
        return self::storeImage($file, 'ads/' . date('Y/m'), 1600, 0);
    }

    /**
     * @param array<string, mixed> $file
     * @return array{path:string,thumb_path:string,mime:string,size_bytes:int,width:int,height:int}
     */
    private static function storeImage(array $file, string $subDirectory, int $maxEdge, int $thumbEdge): array
    {
        if (!isset($file['error'], $file['tmp_name'], $file['size']) || $file['error'] !== UPLOAD_ERR_OK) {
            throw new HttpException(422, 'UPLOAD_FAILED', 'بارگذاری تصویر کامل نشد. دوباره تلاش کنید.');
        }

        $maxBytes = max(1, Config::get('upload_max_mb', 5)) * 1024 * 1024;
        if ((int) $file['size'] <= 0 || (int) $file['size'] > $maxBytes) {
            throw new HttpException(422, 'UPLOAD_TOO_LARGE', 'حجم تصویر بیش از حد مجاز است.');
        }

        if (!is_uploaded_file((string) $file['tmp_name'])) {
            throw new HttpException(422, 'UPLOAD_FAILED', 'فایل بارگذاری‌شده معتبر نیست.');
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime = (string) $finfo->file((string) $file['tmp_name']);
        if (!in_array($mime, self::ALLOWED, true)) {
            throw new HttpException(422, 'UPLOAD_TYPE_INVALID', 'فقط تصویرهای JPG، PNG و WEBP پذیرفته می‌شوند.');
        }

        $info = @getimagesize((string) $file['tmp_name']);
        if ($info === false || $info[0] < 200 || $info[1] < 150) {
            throw new HttpException(422, 'UPLOAD_TYPE_INVALID', 'تصویر معتبر نیست یا ابعاد آن بسیار کوچک است.');
        }

        $contents = file_get_contents((string) $file['tmp_name']);
        if ($contents === false) {
            throw new HttpException(422, 'UPLOAD_FAILED', 'خواندن تصویر ممکن نشد.');
        }

        // Re-encoding strips EXIF metadata and neutralises malformed images.
        $source = @imagecreatefromstring($contents);
        if ($source === false) {
            throw new HttpException(422, 'UPLOAD_TYPE_INVALID', 'تصویر قابل پردازش نیست.');
        }

        $source = self::applyOrientation($source, (string) $file['tmp_name'], $mime);
        [$width, $height] = [imagesx($source), imagesy($source)];
        $scaled = self::resize($source, min(self::MAX_EDGE, $maxEdge), $width, $height);
        if ($scaled !== $source) {
            imagedestroy($source);
        }

        $relativeDir = trim((string) Config::get('upload_dir', 'storage/uploads'), '/') . '/' . trim($subDirectory, '/');
        $absoluteDir = NAZRIYAB_BACKEND . '/' . $relativeDir;
        if (!is_dir($absoluteDir) && !mkdir($absoluteDir, 0750, true) && !is_dir($absoluteDir)) {
            throw new HttpException(500, 'UPLOAD_FAILED', 'پوشه ذخیره تصویر ایجاد نشد.');
        }

        $name = bin2hex(random_bytes(16));
        $path = $absoluteDir . '/' . $name . '.jpg';
        $thumbPath = null;

        if (!imagejpeg($scaled, $path, 82)) {
            imagedestroy($scaled);
            throw new HttpException(500, 'UPLOAD_FAILED', 'ذخیره تصویر ممکن نشد.');
        }

        $finalWidth = imagesx($scaled);
        $finalHeight = imagesy($scaled);

        if ($thumbEdge > 0) {
            $thumb = self::resize($scaled, min($thumbEdge, $thumbEdge), $finalWidth, $finalHeight);
            $thumbAbsolute = $absoluteDir . '/' . $name . '_thumb.jpg';
            if (imagejpeg($thumb, $thumbAbsolute, 80)) {
                $thumbPath = $relativeDir . '/' . $name . '_thumb.jpg';
            }
            if ($thumb !== $scaled) {
                imagedestroy($thumb);
            }
        }

        imagedestroy($scaled);
        @chmod($path, 0640);
        if ($thumbPath !== null) {
            @chmod(NAZRIYAB_BACKEND . '/' . $thumbPath, 0640);
        }

        return [
            'path'       => '/' . $relativeDir . '/' . $name . '.jpg',
            'thumb_path' => $thumbPath !== null ? '/' . $thumbPath : null,
            'mime'       => 'image/jpeg',
            'size_bytes' => (int) (filesize($path) ?: 0),
            'width'      => $finalWidth,
            'height'     => $finalHeight,
        ];
    }

    /** @return resource|\GdImage */
    private static function applyOrientation($image, string $tmpPath, string $mime)
    {
        if (function_exists('exif_read_data') && function_exists('imagerotate') && $mime === 'image/jpeg') {
            $exif = @exif_read_data($tmpPath);
            $orientation = (int) ($exif['Orientation'] ?? 0);
            $angle = match ($orientation) {
                3 => 180,
                6 => -90,
                8 => 90,
                default => 0,
            };
            if ($angle !== 0) {
                $rotated = imagerotate($image, $angle, 0);
                if ($rotated !== false) {
                    imagedestroy($image);

                    return $rotated;
                }
            }
        }

        return $image;
    }

    /** @return resource|\GdImage */
    private static function resize($image, int $maxEdge, int $width, int $height)
    {
        $largest = max($width, $height);
        if ($largest <= $maxEdge) {
            return $image;
        }

        $ratio = $maxEdge / $largest;
        $newWidth = max(1, (int) round($width * $ratio));
        $newHeight = max(1, (int) round($height * $ratio));
        $canvas = imagecreatetruecolor($newWidth, $newHeight);
        $white = imagecolorallocate($canvas, 255, 255, 255);
        imagefill($canvas, 0, 0, $white);
        imagecopyresampled($canvas, $image, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);

        return $canvas;
    }

    public static function absolutePath(string $relative): ?string
    {
        $base = realpath(NAZRIYAB_BACKEND . '/' . trim((string) Config::get('upload_dir', 'storage/uploads'), '/'));
        if ($base === false) {
            return null;
        }

        $candidate = realpath(NAZRIYAB_BACKEND . '/' . ltrim($relative, '/'));
        if ($candidate === false || !str_starts_with($candidate, $base . DIRECTORY_SEPARATOR)) {
            return null;
        }

        return $candidate;
    }

    public static function delete(?string $relative): void
    {
        if ($relative === null || $relative === '') {
            return;
        }

        $path = self::absolutePath($relative);
        if ($path !== null && is_file($path)) {
            @unlink($path);
        }
    }

    public static function serve(string $absolutePath): void
    {
        if (!is_file($absolutePath)) {
            throw new HttpException(404, 'IMAGE_NOT_FOUND', 'تصویر پیدا نشد.');
        }

        $size = filesize($absolutePath) ?: 0;
        $etag = '"' . md5($absolutePath . '|' . $size . '|' . filemtime($absolutePath)) . '"';

        if (($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag) {
            http_response_code(304);
            header('ETag: ' . $etag);
            exit;
        }

        header('Content-Type: image/jpeg');
        header('Content-Length: ' . $size);
        header('Cache-Control: public, max-age=86400');
        header('ETag: ' . $etag);
        header('X-Content-Type-Options: nosniff');

        if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'HEAD') {
            readfile($absolutePath);
        }
        exit;
    }
}

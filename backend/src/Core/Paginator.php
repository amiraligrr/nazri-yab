<?php

declare(strict_types=1);

namespace NazriYab\Core;

final class Paginator
{
    /** @return array{page:int,per_page:int,offset:int} */
    public static function params(Request $request, int $defaultPerPage = 20, int $maxPerPage = 100): array
    {
        $page = max(1, (int) ($request->input('page', 1) ?? 1));
        $perPage = (int) ($request->input('per_page', $defaultPerPage) ?? $defaultPerPage);
        $perPage = max(1, min($maxPerPage, $perPage));

        return [
            'page'     => $page,
            'per_page' => $perPage,
            'offset'   => ($page - 1) * $perPage,
        ];
    }

    /** @return array{page:int,per_page:int,total:int,total_pages:int} */
    public static function meta(int $total, int $page, int $perPage): array
    {
        return [
            'page'        => $page,
            'per_page'    => $perPage,
            'total'       => $total,
            'total_pages' => $perPage > 0 ? (int) ceil($total / $perPage) : 0,
        ];
    }
}

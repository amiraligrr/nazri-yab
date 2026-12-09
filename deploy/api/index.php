<?php

declare(strict_types=1);

/**
 * Public API front controller for the cPanel deployment layout:
 *   /api/index.php  ->  /_backend/bootstrap.php
 */
require __DIR__ . '/../_backend/bootstrap.php';

NazriYab\Core\App::run(NazriYab\Core\Request::capture());

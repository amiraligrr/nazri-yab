<?php

declare(strict_types=1);

use NazriYab\Core\App;
use NazriYab\Core\Request;

require __DIR__ . '/../bootstrap.php';

App::run(Request::capture());

#!/bin/sh
set -e

# Install PHP dependencies on first boot. Development only: production images
# build a vendor/ directory at build time (or run composer on the host).
if [ ! -d vendor ] && [ -f composer.json ]; then
  echo "[entrypoint] Installing composer dependencies..."
  composer install --no-interaction --prefer-dist --no-progress || {
    echo "[entrypoint] WARNING: composer install failed; the built-in PSR-4 autoloader will be used."
  }
fi

exec "$@"

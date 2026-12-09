#!/bin/sh
set -e
export DEBIAN_FRONTEND=noninteractive
sed -i "s|http://deb.debian.org|https://mirrors.aliyun.com|g" /etc/apt/sources.list.d/debian.sources 2>/dev/null || true
apt-get update
apt-get install -y --no-install-recommends libpng-dev libjpeg62-turbo-dev libfreetype6-dev libicu-dev unzip curl
docker-php-ext-configure gd --with-freetype --with-jpeg
docker-php-ext-install -j"$(nproc)" pdo_mysql gd intl opcache
a2enmod rewrite headers
sed -ri -e 's!/var/www/html!/var/www/backend/public!g' /etc/apache2/sites-available/*.conf
printf '<Directory /var/www/backend/public>\n    Options -Indexes +FollowSymLinks\n    AllowOverride All\n    Require all granted\n</Directory>\n' > /etc/apache2/conf-available/nazriyab.conf
a2enconf nazriyab
curl -sS https://getcomposer.org/installer -o /tmp/composer-setup.php
php /tmp/composer-setup.php --install-dir=/usr/local/bin --filename=composer
rm /tmp/composer-setup.php
rm -rf /var/lib/apt/lists/*
echo BASE_READY

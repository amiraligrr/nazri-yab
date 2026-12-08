FROM docker.arvancloud.ir/library/php:8.2-apache

ENV APACHE_DOCUMENT_ROOT=/var/www/backend/public

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        libpng-dev \
        libjpeg62-turbo-dev \
        libfreetype6-dev \
        libicu-dev \
        unzip \
        curl \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j"$(nproc)" pdo_mysql gd intl opcache \
    && a2enmod rewrite headers \
    && sed -ri -e 's!/var/www/html!/var/www/backend/public!g' /etc/apache2/sites-available/*.conf \
    && printf '<Directory /var/www/backend/public>\n    Options -Indexes +FollowSymLinks\n    AllowOverride All\n    Require all granted\n</Directory>\n' > /etc/apache2/conf-available/nazriyab.conf \
    && a2enconf nazriyab \
    && rm -rf /var/lib/apt/lists/*

RUN curl -sS https://getcomposer.org/installer -o /tmp/composer-setup.php \
    && php /tmp/composer-setup.php --install-dir=/usr/local/bin --filename=composer \
    && rm /tmp/composer-setup.php

COPY docker/php/php.ini /usr/local/etc/php/conf.d/zz-nazriyab.ini
COPY docker/php/entrypoint.sh /usr/local/bin/entrypoint
RUN chmod +x /usr/local/bin/entrypoint

WORKDIR /var/www/backend

ENTRYPOINT ["entrypoint"]
CMD ["apache2-foreground"]

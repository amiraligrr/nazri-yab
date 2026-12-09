ARG PHP_BASE_IMAGE=nazriyab/php-base:8.2
FROM ${PHP_BASE_IMAGE}

ENV APACHE_DOCUMENT_ROOT=/var/www/backend/public

RUN sed -ri -e 's!/var/www/html!/var/www/backend/public!g' /etc/apache2/sites-available/*.conf \
    && printf '<Directory /var/www/backend/public>\n    Options -Indexes +FollowSymLinks\n    AllowOverride All\n    Require all granted\n</Directory>\n' > /etc/apache2/conf-available/nazriyab.conf \
    && a2enconf nazriyab

COPY docker/php/php.ini /usr/local/etc/php/conf.d/zz-nazriyab.ini
COPY docker/php/entrypoint.sh /usr/local/bin/entrypoint
RUN chmod +x /usr/local/bin/entrypoint

WORKDIR /var/www/backend

ENTRYPOINT ["entrypoint"]
CMD ["apache2-foreground"]

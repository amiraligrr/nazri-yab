INSERT INTO app_settings (setting_key, setting_value, is_public)
VALUES ('bazaar_download_url', '', 1)
ON DUPLICATE KEY UPDATE setting_key = VALUES(setting_key);

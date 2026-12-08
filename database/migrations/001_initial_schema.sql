-- ---------------------------------------------------------------------------
-- NazriYab — initial schema (MySQL 8.0+ / MariaDB 10.6+ compatible where
-- possible; JSON and generated columns are used).
-- Charset: utf8mb4 / utf8mb4_unicode_ci — required for Persian content.
-- All DATETIME values are stored in Asia/Tehran local time (see README).
-- ---------------------------------------------------------------------------

CREATE TABLE provinces (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name          VARCHAR(100) NOT NULL,
  slug          VARCHAR(100) NOT NULL,
  sort_order    SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_provinces_slug (slug),
  UNIQUE KEY uq_provinces_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE cities (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  province_id   INT UNSIGNED NOT NULL,
  name          VARCHAR(100) NOT NULL,
  slug          VARCHAR(120) NOT NULL,
  latitude      DECIMAL(10,7) NULL,
  longitude     DECIMAL(10,7) NULL,
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cities_province_name (province_id, name),
  KEY idx_cities_province (province_id, is_active),
  CONSTRAINT fk_cities_province FOREIGN KEY (province_id) REFERENCES provinces (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE users (
  id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  first_name            VARCHAR(60) NOT NULL,
  last_name             VARCHAR(60) NOT NULL,
  age                   TINYINT UNSIGNED NOT NULL,
  phone                 VARCHAR(11) NOT NULL,
  province_id           INT UNSIGNED NOT NULL,
  city_id               INT UNSIGNED NOT NULL,
  status                ENUM('active','blocked') NOT NULL DEFAULT 'active',
  phone_verified        TINYINT(1) NOT NULL DEFAULT 0,
  terms_version         VARCHAR(20) NOT NULL,
  privacy_version       VARCHAR(20) NOT NULL,
  terms_accepted_at     DATETIME NOT NULL,
  privacy_accepted_at   DATETIME NOT NULL,
  last_active_at        DATETIME NULL,
  created_at            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at            DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_phone (phone),
  KEY idx_users_city (city_id),
  KEY idx_users_created (created_at),
  KEY idx_users_last_active (last_active_at),
  CONSTRAINT fk_users_province FOREIGN KEY (province_id) REFERENCES provinces (id),
  CONSTRAINT fk_users_city FOREIGN KEY (city_id) REFERENCES cities (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE user_sessions (
  id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id             BIGINT UNSIGNED NOT NULL,
  token_hash          CHAR(64) NOT NULL,
  device_label        VARCHAR(120) NULL,
  platform            ENUM('android','web','unknown') NOT NULL DEFAULT 'unknown',
  app_version         VARCHAR(20) NULL,
  user_agent          VARCHAR(255) NULL,
  ip_hash             CHAR(64) NULL,
  created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_used_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at          DATETIME NOT NULL,
  absolute_expires_at DATETIME NOT NULL,
  revoked_at          DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_sessions_token (token_hash),
  KEY idx_user_sessions_user (user_id, revoked_at),
  KEY idx_user_sessions_expiry (expires_at),
  CONSTRAINT fk_user_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE reports (
  id                   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id            CHAR(12) NOT NULL,
  user_id              BIGINT UNSIGNED NOT NULL,
  report_type          ENUM('nazri','mokeb','salavati','other') NOT NULL DEFAULT 'nazri',
  ownership            ENUM('own','not_own','unsure') NOT NULL DEFAULT 'not_own',
  title                VARCHAR(120) NOT NULL,
  menu                 VARCHAR(160) NOT NULL,
  food_category        ENUM('hot_meal','breakfast','dessert','drink','other') NOT NULL DEFAULT 'hot_meal',
  description          TEXT NULL,
  province_id          INT UNSIGNED NOT NULL,
  city_id              INT UNSIGNED NOT NULL,
  address              VARCHAR(255) NOT NULL,
  latitude             DECIMAL(10,7) NOT NULL,
  longitude            DECIMAL(10,7) NOT NULL,
  starts_at            DATETIME NOT NULL,
  ends_at              DATETIME NOT NULL,
  status               ENUM('pending','approved','rejected','needs_revision','expired') NOT NULL DEFAULT 'pending',
  moderation_status    ENUM('clean','flagged') NOT NULL DEFAULT 'clean',
  moderation_summary   VARCHAR(500) NULL,
  rejection_reason     VARCHAR(500) NULL,
  reviewer_id          BIGINT UNSIGNED NULL,
  reviewed_at          DATETIME NULL,
  approved_at          DATETIME NULL,
  closed_at            DATETIME NULL,
  view_count           INT UNSIGNED NOT NULL DEFAULT 0,
  created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at           DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_reports_public (public_id),
  KEY idx_reports_public_map (status, starts_at, ends_at, deleted_at),
  KEY idx_reports_geo (status, latitude, longitude),
  KEY idx_reports_city (status, city_id),
  KEY idx_reports_user (user_id, created_at),
  KEY idx_reports_expiry (status, ends_at),
  KEY idx_reports_created (created_at),
  KEY idx_reports_moderation (moderation_status, status),
  CONSTRAINT fk_reports_user FOREIGN KEY (user_id) REFERENCES users (id),
  CONSTRAINT fk_reports_province FOREIGN KEY (province_id) REFERENCES provinces (id),
  CONSTRAINT fk_reports_city FOREIGN KEY (city_id) REFERENCES cities (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE report_images (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  report_id    BIGINT UNSIGNED NOT NULL,
  path         VARCHAR(255) NOT NULL,
  thumb_path   VARCHAR(255) NULL,
  mime         VARCHAR(50) NOT NULL,
  size_bytes   INT UNSIGNED NOT NULL,
  width        SMALLINT UNSIGNED NOT NULL,
  height       SMALLINT UNSIGNED NOT NULL,
  sort_order   TINYINT UNSIGNED NOT NULL DEFAULT 0,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_report_images_report (report_id, sort_order),
  CONSTRAINT fk_report_images_report FOREIGN KEY (report_id) REFERENCES reports (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE report_status_history (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  report_id   BIGINT UNSIGNED NOT NULL,
  from_status VARCHAR(20) NULL,
  to_status   VARCHAR(20) NOT NULL,
  actor_type  ENUM('user','admin','system') NOT NULL,
  actor_id    BIGINT UNSIGNED NULL,
  reason      VARCHAR(500) NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_status_history_report (report_id, created_at),
  CONSTRAINT fk_status_history_report FOREIGN KEY (report_id) REFERENCES reports (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE report_closure_requests (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id    CHAR(12) NOT NULL,
  report_id    BIGINT UNSIGNED NOT NULL,
  user_id      BIGINT UNSIGNED NOT NULL,
  reason       VARCHAR(500) NULL,
  status       ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  reviewed_by  BIGINT UNSIGNED NULL,
  review_note  VARCHAR(500) NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at  DATETIME NULL,
  pending_key  VARCHAR(40) GENERATED ALWAYS AS (
    IF(status = 'pending', CONCAT(report_id, '-', user_id), NULL)
  ) STORED,
  PRIMARY KEY (id),
  UNIQUE KEY uq_closure_public (public_id),
  UNIQUE KEY uq_closure_pending (pending_key),
  KEY idx_closure_status (status, created_at),
  KEY idx_closure_report (report_id),
  CONSTRAINT fk_closure_report FOREIGN KEY (report_id) REFERENCES reports (id) ON DELETE CASCADE,
  CONSTRAINT fk_closure_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE donation_products (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  product_id     VARCHAR(100) NOT NULL,
  title          VARCHAR(100) NOT NULL,
  amount_toman   INT UNSIGNED NOT NULL,
  is_active      TINYINT(1) NOT NULL DEFAULT 1,
  sort_order     SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_donation_products_product (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE donations (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id         CHAR(12) NOT NULL,
  user_id           BIGINT UNSIGNED NOT NULL,
  product_id        VARCHAR(100) NOT NULL,
  amount_toman      INT UNSIGNED NOT NULL,
  provider          ENUM('myket') NOT NULL DEFAULT 'myket',
  purchase_token_hash CHAR(64) NOT NULL,
  provider_order_id VARCHAR(150) NULL,
  status            ENUM('pending','verified','failed','refunded') NOT NULL DEFAULT 'pending',
  signature_verified TINYINT(1) NOT NULL DEFAULT 0,
  show_name         TINYINT(1) NOT NULL DEFAULT 0,
  show_amount       TINYINT(1) NOT NULL DEFAULT 0,
  display_name      VARCHAR(60) NULL,
  failure_reason    VARCHAR(255) NULL,
  payload_json      JSON NULL,
  verified_at       DATETIME NULL,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_donations_public (public_id),
  UNIQUE KEY uq_donations_token (purchase_token_hash),
  KEY idx_donations_user (user_id, created_at),
  KEY idx_donations_status (status, created_at),
  CONSTRAINT fk_donations_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE donation_events (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  donation_id  BIGINT UNSIGNED NOT NULL,
  event        VARCHAR(50) NOT NULL,
  detail_json  JSON NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_donation_events_donation (donation_id, created_at),
  CONSTRAINT fk_donation_events_donation FOREIGN KEY (donation_id) REFERENCES donations (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE supporters (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id          BIGINT UNSIGNED NOT NULL,
  display_name     VARCHAR(60) NULL,
  show_public      TINYINT(1) NOT NULL DEFAULT 0,
  show_amount      TINYINT(1) NOT NULL DEFAULT 0,
  total_toman      BIGINT UNSIGNED NOT NULL DEFAULT 0,
  donations_count  INT UNSIGNED NOT NULL DEFAULT 0,
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_supporters_user (user_id),
  KEY idx_supporters_public (show_public, total_toman),
  CONSTRAINT fk_supporters_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE advertisements (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title        VARCHAR(100) NOT NULL,
  image_path   VARCHAR(255) NOT NULL,
  target_url   VARCHAR(500) NULL,
  placement    ENUM('landing','web_home','web_support','app_home','app_support') NOT NULL,
  starts_at    DATETIME NOT NULL,
  ends_at      DATETIME NOT NULL,
  is_active    TINYINT(1) NOT NULL DEFAULT 1,
  impressions  INT UNSIGNED NOT NULL DEFAULT 0,
  clicks       INT UNSIGNED NOT NULL DEFAULT 0,
  created_by   BIGINT UNSIGNED NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at   DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_ads_placement (placement, is_active, starts_at, ends_at, deleted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE ad_events (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ad_id        BIGINT UNSIGNED NOT NULL,
  event        ENUM('impression','click') NOT NULL,
  user_id      BIGINT UNSIGNED NULL,
  visitor_hash CHAR(64) NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_ad_events_ad (ad_id, event, created_at),
  CONSTRAINT fk_ad_events_ad FOREIGN KEY (ad_id) REFERENCES advertisements (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE moderation_rules (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  type             ENUM('word','phrase','regex','allow') NOT NULL DEFAULT 'word',
  term             VARCHAR(190) NOT NULL,
  normalized_term  VARCHAR(190) NULL,
  severity         ENUM('block','review') NOT NULL DEFAULT 'block',
  category         VARCHAR(50) NOT NULL DEFAULT 'abuse',
  note             VARCHAR(255) NULL,
  is_active        TINYINT(1) NOT NULL DEFAULT 1,
  created_by       BIGINT UNSIGNED NULL,
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_moderation_rule (type, term),
  KEY idx_moderation_active (is_active, type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE moderation_logs (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id         BIGINT UNSIGNED NULL,
  admin_id        BIGINT UNSIGNED NULL,
  channel         VARCHAR(50) NOT NULL,
  field           VARCHAR(50) NOT NULL,
  original_text   TEXT NOT NULL,
  normalized_text TEXT NULL,
  matched_rules   JSON NULL,
  action          ENUM('allowed','blocked','flagged') NOT NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_moderation_logs_created (created_at),
  KEY idx_moderation_logs_action (action, created_at),
  KEY idx_moderation_logs_user (user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE support_messages (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id   CHAR(12) NOT NULL,
  user_id     BIGINT UNSIGNED NULL,
  name        VARCHAR(80) NULL,
  subject     VARCHAR(120) NOT NULL,
  message     TEXT NOT NULL,
  status      ENUM('open','answered','closed') NOT NULL DEFAULT 'open',
  reply       TEXT NULL,
  replied_by  BIGINT UNSIGNED NULL,
  replied_at  DATETIME NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_support_public (public_id),
  KEY idx_support_status (status, created_at),
  KEY idx_support_user (user_id, created_at),
  CONSTRAINT fk_support_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE admin_users (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username       VARCHAR(60) NOT NULL,
  display_name   VARCHAR(80) NOT NULL,
  password_hash  VARCHAR(255) NOT NULL,
  role           ENUM('super_admin') NOT NULL DEFAULT 'super_admin',
  is_active      TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at  DATETIME NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at     DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE admin_sessions (
  id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id            BIGINT UNSIGNED NOT NULL,
  token_hash          CHAR(64) NOT NULL,
  user_agent          VARCHAR(255) NULL,
  ip_hash             CHAR(64) NULL,
  created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_used_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at          DATETIME NOT NULL,
  absolute_expires_at DATETIME NOT NULL,
  revoked_at          DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_sessions_token (token_hash),
  KEY idx_admin_sessions_admin (admin_id, revoked_at),
  CONSTRAINT fk_admin_sessions_admin FOREIGN KEY (admin_id) REFERENCES admin_users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE admin_audit_logs (
  id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id     BIGINT UNSIGNED NULL,
  action       VARCHAR(80) NOT NULL,
  entity_type  VARCHAR(60) NOT NULL,
  entity_id    VARCHAR(60) NULL,
  before_json  JSON NULL,
  after_json   JSON NULL,
  ip_hash      CHAR(64) NULL,
  user_agent   VARCHAR(255) NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_admin (admin_id, created_at),
  KEY idx_audit_entity (entity_type, entity_id),
  KEY idx_audit_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE system_logs (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  level       ENUM('debug','info','warning','error','critical') NOT NULL DEFAULT 'info',
  channel     VARCHAR(50) NOT NULL DEFAULT 'app',
  message     VARCHAR(500) NOT NULL,
  context_json JSON NULL,
  request_id  CHAR(36) NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_system_logs_level (level, created_at),
  KEY idx_system_logs_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE app_settings (
  setting_key   VARCHAR(100) NOT NULL,
  setting_value TEXT NOT NULL,
  is_public     TINYINT(1) NOT NULL DEFAULT 0,
  updated_by    BIGINT UNSIGNED NULL,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE legal_documents (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  type        ENUM('terms','privacy') NOT NULL,
  version     VARCHAR(20) NOT NULL,
  title       VARCHAR(150) NOT NULL,
  body_md     MEDIUMTEXT NOT NULL,
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_by  BIGINT UNSIGNED NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_legal_version (type, version),
  KEY idx_legal_active (type, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE rate_limits (
  bucket        CHAR(64) NOT NULL,
  window_start  DATETIME NOT NULL,
  hits          INT UNSIGNED NOT NULL DEFAULT 0,
  expires_at    DATETIME NOT NULL,
  PRIMARY KEY (bucket),
  KEY idx_rate_limits_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE idempotency_keys (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  key_hash        CHAR(64) NOT NULL,
  scope           VARCHAR(120) NOT NULL,
  endpoint        VARCHAR(120) NOT NULL,
  response_status SMALLINT UNSIGNED NOT NULL,
  response_json   MEDIUMTEXT NOT NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at      DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_idempotency (key_hash, scope, endpoint),
  KEY idx_idempotency_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

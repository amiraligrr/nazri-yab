-- ---------------------------------------------------------------------------
-- Separate in-app purchase catalogs and verification paths for Myket and
-- Cafe Bazaar. Existing rows remain Myket by default.
-- ---------------------------------------------------------------------------

ALTER TABLE donation_products
  ADD COLUMN store ENUM('myket','bazaar') NOT NULL DEFAULT 'myket' AFTER id,
  DROP INDEX uq_donation_products_product,
  ADD UNIQUE KEY uq_donation_products_store_product (store, product_id),
  ADD KEY idx_donation_products_store (store, is_active, sort_order);

ALTER TABLE donations
  MODIFY COLUMN provider ENUM('myket','bazaar') NOT NULL DEFAULT 'myket',
  ADD COLUMN verification_method ENUM('rsa_signature','server_api') NULL AFTER signature_verified,
  ADD KEY idx_donations_store (provider, status, created_at);

UPDATE donations SET verification_method = 'rsa_signature' WHERE provider = 'myket' AND verification_method IS NULL;

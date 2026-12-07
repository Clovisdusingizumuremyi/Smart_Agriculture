-- =====================================================================
--  Migration V4: server-side buyer cart, crop profit/loss, 3 languages (MySQL 8)
--  Hibernate (ddl-auto=update) adds these automatically; this script is
--  for databases managed manually. Back up first.
-- =====================================================================
USE smart_agriculture;

-- Buyer carts (farmers can see which of their products are in carts)
CREATE TABLE IF NOT EXISTS cart_items (
  id         BIGINT NOT NULL AUTO_INCREMENT,
  buyer_id   BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  quantity   DECIMAL(12,2) NOT NULL,
  created_at DATETIME(6) NOT NULL,
  updated_at DATETIME(6),
  PRIMARY KEY (id),
  CONSTRAINT uk_cart_buyer_product UNIQUE (buyer_id, product_id),
  CONSTRAINT fk_cart_items_buyer   FOREIGN KEY (buyer_id)   REFERENCES users (id),
  CONSTRAINT fk_cart_items_product FOREIGN KEY (product_id) REFERENCES products (id)
) ENGINE=InnoDB;

-- Crop profit/loss: costs and sales can be linked to a crop planting
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS planting_id BIGINT;
ALTER TABLE sales    ADD COLUMN IF NOT EXISTS planting_id BIGINT;
ALTER TABLE expenses ADD CONSTRAINT fk_expenses_planting FOREIGN KEY (planting_id) REFERENCES planting_records (id);
ALTER TABLE sales    ADD CONSTRAINT fk_sales_planting    FOREIGN KEY (planting_id) REFERENCES planting_records (id);

-- Interface language saved per user: en (default), rw, fr
ALTER TABLE users ADD COLUMN IF NOT EXISTS language VARCHAR(5) NOT NULL DEFAULT 'en';

-- Advisory articles in Kinyarwanda and French (optional; English is shown when empty)
ALTER TABLE advisory_articles
  ADD COLUMN IF NOT EXISTS title_rw   VARCHAR(150),
  ADD COLUMN IF NOT EXISTS summary_rw VARCHAR(300),
  ADD COLUMN IF NOT EXISTS content_rw VARCHAR(8000),
  ADD COLUMN IF NOT EXISTS title_fr   VARCHAR(150),
  ADD COLUMN IF NOT EXISTS summary_fr VARCHAR(300),
  ADD COLUMN IF NOT EXISTS content_fr VARCHAR(8000);

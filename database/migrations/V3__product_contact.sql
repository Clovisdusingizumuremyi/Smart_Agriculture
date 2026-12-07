-- =====================================================================
--  Migration V3: farmer-buyer direct contact (MySQL 8)
--  Hibernate (ddl-auto=update) adds these automatically; this script is
--  for databases managed manually. Back up first.
-- =====================================================================
USE smart_agriculture;

ALTER TABLE users    ADD COLUMN IF NOT EXISTS whatsapp_number VARCHAR(30),
                     ADD COLUMN IF NOT EXISTS contact_email VARCHAR(150),
                     ADD COLUMN IF NOT EXISTS show_whatsapp BIT NOT NULL DEFAULT 0,
                     ADD COLUMN IF NOT EXISTS show_email BIT NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS availability ENUM('AVAILABLE','LIMITED','SOLD_OUT') NOT NULL DEFAULT 'AVAILABLE',
                     ADD COLUMN IF NOT EXISTS view_count BIGINT NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS product_images (
  product_id BIGINT NOT NULL,
  position   INT NOT NULL,
  file_name  VARCHAR(100) NOT NULL,
  PRIMARY KEY (product_id, position),
  CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products (id)
) ENGINE=InnoDB;

-- PRIVACY: existing farmers start with their contact details HIDDEN (show_* = 0).
-- They choose what to share in Profile > Marketplace contact settings.
-- New accounts default to visible (they accept this when publishing).
-- Existing published products stay published; they show no contact buttons until the farmer opts in.

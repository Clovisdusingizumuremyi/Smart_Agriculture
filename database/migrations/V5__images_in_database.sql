-- =====================================================================
--  Migration V5: uploaded images stored in the database (MySQL 8)
--  Needed for hosting with a temporary disk (e.g. Render free plan).
--  Hibernate (ddl-auto=update) creates this table automatically.
--  Images saved on disk by older versions are still served from app.upload-dir.
-- =====================================================================
USE smart_agriculture;

CREATE TABLE IF NOT EXISTS stored_files (
  name         VARCHAR(100) NOT NULL,
  content_type VARCHAR(50)  NOT NULL,
  size_bytes   BIGINT       NOT NULL,
  data         LONGBLOB     NOT NULL,
  created_at   DATETIME(6)  NOT NULL,
  PRIMARY KEY (name)
) ENGINE=InnoDB;

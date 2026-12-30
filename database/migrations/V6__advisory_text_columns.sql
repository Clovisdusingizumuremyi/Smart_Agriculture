-- =====================================================================
--  Migration V6: advisory article texts as LONGTEXT (MySQL 8)
--  Three VARCHAR(8000) utf8mb4 columns exceed MySQL's 65,535-byte row
--  limit, so CREATE/ALTER of advisory_articles fails. LONGTEXT is stored
--  outside the row. Hibernate (ddl-auto=update) creates new tables this
--  way; run this only on a database where the table already exists.
-- =====================================================================
USE smart_agriculture;
ALTER TABLE advisory_articles
  MODIFY content    LONGTEXT NOT NULL,
  MODIFY content_rw LONGTEXT,
  MODIFY content_fr LONGTEXT;

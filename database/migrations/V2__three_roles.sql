-- =====================================================================
--  Migration V2: 6 roles  ->  ADMIN / FARMER / BUYER     (MySQL 8)
--  Run ONLY on a database created with version 1 (BACK IT UP FIRST):
--     mysqldump -u root -p smart_agriculture > backup_before_v2.sql
--     mysql -u root -p smart_agriculture < database/migrations/V2__three_roles.sql
--  The backend performs the same steps automatically at startup
--  (LegacyRoleMigration.java), so running this script is optional.
--  No user, farm or task data is deleted.
-- =====================================================================
USE smart_agriculture;

-- 1. New columns (Hibernate also adds them automatically with ddl-auto=update)
ALTER TABLE users        ADD COLUMN IF NOT EXISTS suspended BIT NOT NULL DEFAULT 0,
                         ADD COLUMN IF NOT EXISTS suspension_reason VARCHAR(300),
                         ADD COLUMN IF NOT EXISTS legacy_role VARCHAR(20);
ALTER TABLE farms        ADD COLUMN IF NOT EXISTS manager_name VARCHAR(120),
                         ADD COLUMN IF NOT EXISTS manager_phone VARCHAR(30);
ALTER TABLE farm_workers ADD COLUMN IF NOT EXISTS full_name VARCHAR(120) NOT NULL DEFAULT '',
                         ADD COLUMN IF NOT EXISTS phone VARCHAR(30);
ALTER TABLE tasks        ADD COLUMN IF NOT EXISTS worker_id BIGINT,
                         ADD COLUMN IF NOT EXISTS assignee_name VARCHAR(120) NOT NULL DEFAULT '',
                         ADD COLUMN IF NOT EXISTS assignee_phone VARCHAR(30);

-- 2. Former links to user accounts become optional
ALTER TABLE farm_workers MODIFY worker_id BIGINT NULL;
ALTER TABLE tasks        MODIFY assigned_to BIGINT NULL;

-- 3. Copy people's names/contacts onto the records that referenced their accounts
UPDATE farm_workers fw JOIN users u ON u.id = fw.worker_id SET fw.full_name = u.full_name, fw.phone = u.phone WHERE fw.full_name = '';
UPDATE tasks t JOIN users u ON u.id = t.assigned_to SET t.assignee_name = u.full_name, t.assignee_phone = u.phone WHERE t.assignee_name = '';
UPDATE tasks t JOIN farm_workers fw ON fw.farm_id = t.farm_id AND fw.worker_id = t.assigned_to SET t.worker_id = fw.id WHERE t.worker_id IS NULL;
UPDATE farms f JOIN users u ON u.id = f.manager_id SET f.manager_name = u.full_name, f.manager_phone = u.phone WHERE f.manager_name IS NULL;

-- 4. Accounts with retired roles: keep them, deactivate them, remember the old role
UPDATE users SET legacy_role = role, role = 'FARMER', active = 0
 WHERE role IN ('FARM_MANAGER','FARM_WORKER','AGRI_OFFICER');

-- 5. Restrict the role column to the three supported roles
ALTER TABLE users MODIFY role ENUM('ADMIN','FARMER','BUYER') NOT NULL;

-- 6. The old single-product `orders` table is kept as read-only history.
--    New marketplace orders use market_orders + order_items (created by the application).

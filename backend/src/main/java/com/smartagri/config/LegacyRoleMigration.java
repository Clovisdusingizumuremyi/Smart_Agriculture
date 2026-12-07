package com.smartagri.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.ResultSet;

/**
 * One-time, idempotent migration from the 6-role model to ADMIN / FARMER / BUYER (runs before the data seeder).
 * Nothing is deleted:
 * <ul>
 *   <li>users with FARM_MANAGER, FARM_WORKER or AGRI_OFFICER become FARMER accounts that are DEACTIVATED,
 *       and their old role is kept in users.legacy_role so the administrator can decide what to do with them;</li>
 *   <li>former worker accounts linked to farms are copied into the farm staff list (farm_workers.full_name/phone);</li>
 *   <li>tasks keep their assignee as a name/contact (tasks.assignee_name/phone) and link to the staff record;</li>
 *   <li>farm managers' names/phones are copied onto the farm (farms.manager_name/phone);</li>
 *   <li>columns that used to be mandatory links to user accounts are made optional.</li>
 * </ul>
 * The same steps are available as SQL in database/migrations/V2__three_roles.sql.
 */
@Component
@Order(0)
public class LegacyRoleMigration implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(LegacyRoleMigration.class);
    private final JdbcTemplate jdbc;
    private final DataSource dataSource;

    public LegacyRoleMigration(JdbcTemplate jdbc, DataSource dataSource) {
        this.jdbc = jdbc;
        this.dataSource = dataSource;
    }

    @Override
    public void run(ApplicationArguments args) {
        boolean mysql = isMySql();
        if (mysql) {
            // allow the old role values while converting (no-op if the column was created with 3 values)
            exec("ALTER TABLE users MODIFY role ENUM('ADMIN','FARMER','BUYER','FARM_MANAGER','FARM_WORKER','AGRI_OFFICER') NOT NULL");
            if (hasColumn("farm_workers", "worker_id")) exec("ALTER TABLE farm_workers MODIFY worker_id BIGINT NULL");
            if (hasColumn("tasks", "assigned_to")) exec("ALTER TABLE tasks MODIFY assigned_to BIGINT NULL");
        }
        if (hasColumn("farm_workers", "worker_id")) {
            exec("UPDATE farm_workers fw SET full_name = (SELECT u.full_name FROM users u WHERE u.id = fw.worker_id), "
                    + "phone = (SELECT u.phone FROM users u WHERE u.id = fw.worker_id) "
                    + "WHERE fw.worker_id IS NOT NULL AND (fw.full_name IS NULL OR fw.full_name = '')");
        }
        if (hasColumn("tasks", "assigned_to")) {
            exec("UPDATE tasks t SET assignee_name = (SELECT u.full_name FROM users u WHERE u.id = t.assigned_to), "
                    + "assignee_phone = (SELECT u.phone FROM users u WHERE u.id = t.assigned_to) "
                    + "WHERE t.assigned_to IS NOT NULL AND (t.assignee_name IS NULL OR t.assignee_name = '')");
            exec("UPDATE tasks t SET worker_id = (SELECT MIN(fw.id) FROM farm_workers fw WHERE fw.farm_id = t.farm_id AND fw.worker_id = t.assigned_to) "
                    + "WHERE t.worker_id IS NULL AND t.assigned_to IS NOT NULL");
        }
        if (hasColumn("farms", "manager_id")) {
            exec("UPDATE farms f SET manager_name = (SELECT u.full_name FROM users u WHERE u.id = f.manager_id), "
                    + "manager_phone = (SELECT u.phone FROM users u WHERE u.id = f.manager_id) "
                    + "WHERE f.manager_id IS NOT NULL AND f.manager_name IS NULL");
        }
        int converted = exec("UPDATE users SET legacy_role = role, role = 'FARMER', active = false "
                + "WHERE role IN ('FARM_MANAGER','FARM_WORKER','AGRI_OFFICER')");
        if (converted > 0) {
            log.warn("Role migration: {} account(s) with retired roles were converted to deactivated FARMER accounts "
                    + "(old role kept in users.legacy_role). Review them in Admin > Users.", converted);
        }
        if (mysql) exec("ALTER TABLE users MODIFY role ENUM('ADMIN','FARMER','BUYER') NOT NULL");
    }

    private int exec(String sql) {
        try {
            return jdbc.update(sql);
        } catch (Exception e) {
            log.debug("Migration step skipped ({}): {}", e.getClass().getSimpleName(), sql);
            return 0;
        }
    }

    private boolean isMySql() {
        try (Connection c = dataSource.getConnection()) {
            return c.getMetaData().getDatabaseProductName().toLowerCase().contains("mysql");
        } catch (Exception e) {
            return false;
        }
    }

    private boolean hasColumn(String table, String column) {
        try (Connection c = dataSource.getConnection()) {
            DatabaseMetaData md = c.getMetaData();
            for (String t : new String[]{table, table.toUpperCase()}) {
                for (String col : new String[]{column, column.toUpperCase()}) {
                    try (ResultSet rs = md.getColumns(c.getCatalog(), null, t, col)) {
                        if (rs.next()) return true;
                    }
                }
            }
            return false;
        } catch (Exception e) {
            return false;
        }
    }
}

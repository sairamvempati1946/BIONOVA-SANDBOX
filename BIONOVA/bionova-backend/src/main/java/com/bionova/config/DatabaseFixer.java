package com.bionova.config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import java.util.List;

@Component
public class DatabaseFixer implements CommandLineRunner {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Override
    public void run(String... args) throws Exception {
        try {
            // Find unique constraints on checklist_master that target only chk_cd
            List<String> constraints = jdbcTemplate.queryForList(
                "SELECT con.conname FROM pg_constraint con " +
                "JOIN pg_class rel ON rel.oid = con.conrelid " +
                "WHERE rel.relname = 'checklist_master' AND con.contype = 'u' AND con.conname LIKE '%chk_cd%' " +
                "AND con.conname <> 'uq_chk_task_code'", 
                String.class
            );
            for (String constraint : constraints) {
                System.out.println("Dropping global unique constraint: " + constraint);
                jdbcTemplate.execute("ALTER TABLE checklist_master DROP CONSTRAINT IF EXISTS " + constraint);
            }

            // Also check pg_indexes just in case a unique index was created directly
            List<String> indexes = jdbcTemplate.queryForList(
                "SELECT indexname FROM pg_indexes " +
                "WHERE tablename = 'checklist_master' AND indexdef LIKE '%chk_cd%' AND indexdef LIKE '%UNIQUE%' " +
                "AND indexname NOT LIKE '%uq_chk_task_code%'",
                String.class
            );
            for (String index : indexes) {
                System.out.println("Dropping global unique index: " + index);
                jdbcTemplate.execute("DROP INDEX IF EXISTS " + index);
            }

            try {
                jdbcTemplate.execute("ALTER TABLE checklist_master ALTER COLUMN task_id DROP NOT NULL");
                System.out.println("SUCCESS: Dropped NOT NULL constraint on checklist_master.task_id");
            } catch (Exception e) {}

            try {
                jdbcTemplate.execute("ALTER TABLE process_config ALTER COLUMN task_id DROP NOT NULL");
                System.out.println("SUCCESS: Dropped NOT NULL constraint on process_config.task_id");
            } catch (Exception e) {}

            try {
                jdbcTemplate.execute("ALTER TABLE process_master ALTER COLUMN task_id DROP NOT NULL");
                System.out.println("SUCCESS: Dropped NOT NULL constraint on process_master.task_id");
            } catch (Exception e) {}

            try {
                jdbcTemplate.execute(
                    "DELETE FROM process_config a USING process_config b " +
                    "WHERE a.pc_id < b.pc_id " +
                    "AND a.emp_id = b.emp_id " +
                    "AND COALESCE(a.emp_task_id, -1) = COALESCE(b.emp_task_id, -1) " +
                    "AND COALESCE(a.task_id, -1) = COALESCE(b.task_id, -1) " +
                    "AND COALESCE(a.is_live, false) = COALESCE(b.is_live, false)"
                );
                System.out.println("SUCCESS: Cleaned up duplicate process_config rows");
            } catch (Exception e) {}

            try {
                jdbcTemplate.execute(
                    "CREATE TABLE IF NOT EXISTS inventory_sku_master (" +
                    "id BIGSERIAL PRIMARY KEY, " +
                    "category VARCHAR(50) NOT NULL, " +
                    "option_type VARCHAR(50) NOT NULL, " +
                    "code VARCHAR(50) NOT NULL, " +
                    "label VARCHAR(150) NOT NULL, " +
                    "metadata VARCHAR(255), " +
                    "sort_order INT, " +
                    "is_active BOOLEAN NOT NULL DEFAULT TRUE" +
                    ")"
                );
                jdbcTemplate.execute(
                    "CREATE TABLE IF NOT EXISTS sku_sequence_counter (" +
                    "id BIGSERIAL PRIMARY KEY, " +
                    "category_prefix VARCHAR(20) NOT NULL UNIQUE, " +
                    "current_sequence BIGINT NOT NULL DEFAULT 0, " +
                    "last_assigned_sku VARCHAR(100), " +
                    "updated_at TIMESTAMP" +
                    ")"
                );
                jdbcTemplate.execute("ALTER TABLE inventory_items ADD COLUMN IF NOT EXISTS sku VARCHAR(100)");
                jdbcTemplate.execute("ALTER TABLE inventory_civil_bom ADD COLUMN IF NOT EXISTS sku VARCHAR(100)");
                jdbcTemplate.execute("ALTER TABLE inventory_fasteners ADD COLUMN IF NOT EXISTS sku VARCHAR(100)");
                jdbcTemplate.execute("ALTER TABLE inventory_piping ADD COLUMN IF NOT EXISTS sku VARCHAR(100)");
                // Persist previously-transient Civil BOM attributes
                jdbcTemplate.execute("ALTER TABLE inventory_civil_bom ADD COLUMN IF NOT EXISTS grade_spec VARCHAR(150)");
                jdbcTemplate.execute("ALTER TABLE inventory_civil_bom ADD COLUMN IF NOT EXISTS current_stock DOUBLE PRECISION");
                jdbcTemplate.execute("ALTER TABLE inventory_civil_bom ADD COLUMN IF NOT EXISTS procured_qty DOUBLE PRECISION");
                jdbcTemplate.execute("ALTER TABLE inventory_civil_bom ADD COLUMN IF NOT EXISTS allocated_structure VARCHAR(255)");
                // Persist vendor form attributes that had no column
                jdbcTemplate.execute("ALTER TABLE inventory_vendors ADD COLUMN IF NOT EXISTS payment_terms VARCHAR(100)");
                jdbcTemplate.execute("ALTER TABLE inventory_vendors ADD COLUMN IF NOT EXISTS credit_limit DOUBLE PRECISION");
                jdbcTemplate.execute("ALTER TABLE inventory_vendors ADD COLUMN IF NOT EXISTS contract_value VARCHAR(50)");
                jdbcTemplate.execute("ALTER TABLE inventory_vendors ADD COLUMN IF NOT EXISTS on_time_delivery_rate DOUBLE PRECISION");
                jdbcTemplate.execute("ALTER TABLE inventory_vendors ADD COLUMN IF NOT EXISTS quality_acceptance_rate DOUBLE PRECISION");
                jdbcTemplate.execute("ALTER TABLE inventory_vendors ADD COLUMN IF NOT EXISTS performance_grade VARCHAR(100)");
                jdbcTemplate.execute("ALTER TABLE inventory_vendors ADD COLUMN IF NOT EXISTS address VARCHAR(255)");
                jdbcTemplate.execute("ALTER TABLE inventory_vendors ADD COLUMN IF NOT EXISTS active_contract_ref VARCHAR(100)");
                jdbcTemplate.execute("ALTER TABLE inventory_vendors ADD COLUMN IF NOT EXISTS contract_start_date VARCHAR(20)");
                jdbcTemplate.execute("ALTER TABLE inventory_vendors ADD COLUMN IF NOT EXISTS contract_end_date VARCHAR(20)");
                jdbcTemplate.execute("ALTER TABLE inventory_vendors ADD COLUMN IF NOT EXISTS notes TEXT");
                System.out.println("SUCCESS: Verified & created SKU tables and columns in Supabase Postgres");
            } catch (Exception e) {
                System.err.println("Notice on SKU tables creation: " + e.getMessage());
            }
            
        } catch (Exception e) {
            System.err.println("Error running database fixer: " + e.getMessage());
        }
    }
}

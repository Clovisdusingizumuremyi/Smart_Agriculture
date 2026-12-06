-- =====================================================================
--  Smart Agriculture Management and Monitoring System - MySQL 8 schema
--  Generated from the JPA entities (Hibernate, MySQLDialect) so that the
--  script and the application are always identical. 28 tables, InnoDB,
--  utf8mb4. Foreign keys use RESTRICT (default) so that records that are
--  still referenced cannot be deleted - the API returns HTTP 409 instead.
--
--  Usage:  mysql -u root -p < database/schema.sql
--  (Alternatively the backend creates/updates the schema automatically
--   with spring.jpa.hibernate.ddl-auto=update.)
-- =====================================================================
CREATE DATABASE IF NOT EXISTS smart_agriculture CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smart_agriculture;

create table agro_inputs (reorder_level decimal(12,2) not null, stock_quantity decimal(12,2) not null, unit_cost decimal(12,2), created_at datetime(6) not null, id bigint not null auto_increment, owner_id bigint not null, updated_at datetime(6), unit varchar(20) not null, brand varchar(80), name varchar(100) not null, description varchar(500), input_type enum ('FERTILIZER','PESTICIDE') not null, primary key (id)) engine=InnoDB;
create table audit_logs (created_at datetime(6) not null, entity_id bigint, id bigint not null auto_increment, action varchar(60) not null, entity_type varchar(60), ip_address varchar(60), user_email varchar(150), details varchar(1000), primary key (id)) engine=InnoDB;
create table crop_growth_records (height_cm decimal(8,2), record_date date not null, created_at datetime(6) not null, id bigint not null auto_increment, planting_id bigint not null, recorded_by bigint, updated_at datetime(6), notes varchar(1000), crop_condition enum ('CRITICAL','EXCELLENT','FAIR','GOOD','POOR') not null, stage enum ('FLOWERING','FRUITING','GERMINATION','HARVESTED','MATURITY','SEEDLING','VEGETATIVE') not null, primary key (id)) engine=InnoDB;
create table crop_varieties (maturity_days integer, created_at datetime(6) not null, crop_id bigint not null, id bigint not null auto_increment, updated_at datetime(6), name varchar(80) not null, description varchar(500), primary key (id)) engine=InnoDB;
create table crops (typical_season_days integer, created_at datetime(6) not null, id bigint not null auto_increment, updated_at datetime(6), category varchar(50), name varchar(80) not null, description varchar(1000), primary key (id)) engine=InnoDB;
create table disease_predictions (confidence float(53), simulated bit not null, created_at datetime(6) not null, id bigint not null auto_increment, report_id bigint, updated_at datetime(6), user_id bigint not null, model_name varchar(120), predicted_class varchar(120) not null, guidance varchar(2000), image_path varchar(255) not null, primary key (id)) engine=InnoDB;
create table disease_reports (affected_area_percent float(53), observed_date date not null, created_at datetime(6) not null, field_id bigint not null, id bigint not null auto_increment, planting_id bigint, reported_by bigint not null, reviewed_at datetime(6), reviewed_by bigint, updated_at datetime(6), title varchar(150) not null, officer_guidance varchar(2000), symptoms varchar(2000) not null, image_path varchar(255), report_type enum ('DISEASE','PEST') not null, severity enum ('CRITICAL','HIGH','LOW','MEDIUM') not null, status enum ('OPEN','RESOLVED','TREATING','UNDER_REVIEW') not null, primary key (id)) engine=InnoDB;
create table expenses (amount decimal(14,2) not null, expense_date date not null, created_at datetime(6) not null, farm_id bigint, farmer_id bigint not null, id bigint not null auto_increment, updated_at datetime(6), season varchar(30), description varchar(300), category enum ('EQUIPMENT','FERTILIZER','IRRIGATION','LABOR','OTHER','PESTICIDE','SEEDS','TRANSPORT') not null, primary key (id)) engine=InnoDB;
create table farm_workers (active bit not null, daily_wage decimal(12,2), start_date date, created_at datetime(6) not null, farm_id bigint not null, id bigint not null auto_increment, updated_at datetime(6), worker_id bigint not null, position varchar(80), primary key (id)) engine=InnoDB;
create table farms (latitude float(53), longitude float(53), size_hectares decimal(10,2) not null, created_at datetime(6) not null, id bigint not null auto_increment, manager_id bigint, owner_id bigint not null, updated_at datetime(6), district varchar(80), name varchar(120) not null, location varchar(150) not null, description varchar(1000), primary key (id)) engine=InnoDB;
create table fields (area_hectares decimal(10,2) not null, moisture_threshold float(53) not null, created_at datetime(6) not null, farm_id bigint not null, id bigint not null auto_increment, updated_at datetime(6), irrigation_method varchar(50), soil_type varchar(50), name varchar(100) not null, notes varchar(1000), primary key (id)) engine=InnoDB;
create table harvest_records (harvest_date date not null, quantity_kg decimal(12,2) not null, created_at datetime(6) not null, id bigint not null auto_increment, planting_id bigint not null, recorded_by bigint, updated_at datetime(6), quality_grade varchar(10) not null, notes varchar(500), primary key (id)) engine=InnoDB;
create table input_applications (application_date date not null, quantity decimal(12,2) not null, applied_by bigint, created_at datetime(6) not null, field_id bigint not null, id bigint not null auto_increment, input_id bigint not null, planting_id bigint, updated_at datetime(6), method varchar(60), notes varchar(500), primary key (id)) engine=InnoDB;
create table inventory_records (quantity decimal(12,2) not null, txn_date date not null, unit_cost decimal(12,2), created_at datetime(6) not null, id bigint not null auto_increment, input_id bigint not null, recorded_by bigint, updated_at datetime(6), notes varchar(300), txn_type enum ('ADJUSTMENT','PURCHASE','USAGE') not null, primary key (id)) engine=InnoDB;
create table irrigation_records (cost decimal(12,2), duration_minutes integer not null, water_used_liters decimal(12,2) not null, created_at datetime(6) not null, field_id bigint not null, id bigint not null auto_increment, irrigated_at datetime(6) not null, recorded_by bigint, schedule_id bigint, updated_at datetime(6), method varchar(50), notes varchar(500), primary key (id)) engine=InnoDB;
create table irrigation_schedules (duration_minutes integer not null, planned_water_liters decimal(12,2), reminder_sent bit not null, created_at datetime(6) not null, field_id bigint not null, id bigint not null auto_increment, scheduled_at datetime(6) not null, updated_at datetime(6), notes varchar(500), status enum ('CANCELLED','DONE','MISSED','PENDING') not null, primary key (id)) engine=InnoDB;
create table notifications (is_read bit not null, created_at datetime(6) not null, id bigint not null auto_increment, updated_at datetime(6), user_id bigint not null, link varchar(120), title varchar(150) not null, message varchar(1000) not null, type enum ('DISEASE','HARVEST','IRRIGATION','ORDER','SENSOR','STOCK','SYSTEM','TASK','WEATHER') not null, primary key (id)) engine=InnoDB;
create table orders (quantity decimal(12,2) not null, total_amount decimal(14,2) not null, unit_price decimal(12,2) not null, buyer_id bigint not null, created_at datetime(6) not null, id bigint not null auto_increment, product_id bigint not null, updated_at datetime(6), delivery_address varchar(200), buyer_message varchar(500), farmer_response varchar(500), status enum ('ACCEPTED','CANCELLED','COMPLETED','PENDING','REJECTED') not null, primary key (id)) engine=InnoDB;
create table password_reset_tokens (used bit not null, created_at datetime(6) not null, expires_at datetime(6) not null, id bigint not null auto_increment, updated_at datetime(6), user_id bigint not null, token varchar(64) not null, primary key (id)) engine=InnoDB;
create table planting_records (area_hectares decimal(10,2), expected_harvest_date date, expected_yield_kg decimal(12,2), harvest_reminder_sent bit not null, planting_date date not null, seed_quantity_kg decimal(12,2), created_at datetime(6) not null, crop_id bigint not null, field_id bigint not null, id bigint not null auto_increment, updated_at datetime(6), variety_id bigint, season varchar(30), notes varchar(1000), crop_condition enum ('CRITICAL','EXCELLENT','FAIR','GOOD','POOR') not null, growth_stage enum ('FLOWERING','FRUITING','GERMINATION','HARVESTED','MATURITY','SEEDLING','VEGETATIVE') not null, status enum ('ACTIVE','FAILED','HARVESTED') not null, primary key (id)) engine=InnoDB;
create table products (active bit not null, price_per_unit decimal(12,2) not null, quantity_available decimal(12,2) not null, created_at datetime(6) not null, farmer_id bigint not null, harvest_id bigint, id bigint not null auto_increment, updated_at datetime(6), unit varchar(20) not null, category varchar(50), name varchar(120) not null, location varchar(150), description varchar(1000), primary key (id)) engine=InnoDB;
create table sales (quantity decimal(12,2) not null, sale_date date not null, total_amount decimal(14,2) not null, unit_price decimal(12,2) not null, created_at datetime(6) not null, farmer_id bigint not null, id bigint not null auto_increment, order_id bigint, product_id bigint, updated_at datetime(6), buyer_name varchar(120) not null, product_name varchar(120) not null, notes varchar(500), primary key (id)) engine=InnoDB;
create table sensors (active bit not null, last_moisture float(53), created_at datetime(6) not null, field_id bigint not null, id bigint not null auto_increment, last_reading_at datetime(6), updated_at datetime(6), sensor_type varchar(40) not null, device_id varchar(60) not null, api_key varchar(64) not null, name varchar(80) not null, primary key (id)) engine=InnoDB;
create table soil_readings (humidity float(53), moisture_percent float(53) not null, simulated bit not null, temperature_c float(53), field_id bigint not null, id bigint not null auto_increment, recorded_at datetime(6) not null, sensor_id bigint not null, primary key (id)) engine=InnoDB;
create table tasks (due_date date, assigned_to bigint not null, completed_at datetime(6), created_at datetime(6) not null, created_by bigint not null, farm_id bigint not null, field_id bigint, id bigint not null auto_increment, updated_at datetime(6), title varchar(150) not null, completion_notes varchar(1000), description varchar(1000), priority enum ('HIGH','LOW','MEDIUM') not null, status enum ('CANCELLED','DONE','IN_PROGRESS','TODO') not null, primary key (id)) engine=InnoDB;
create table treatments (recovery_percent integer, treatment_date date not null, created_at datetime(6) not null, id bigint not null auto_increment, recorded_by bigint, report_id bigint not null, updated_at datetime(6), product_used varchar(120), description varchar(1000) not null, primary key (id)) engine=InnoDB;
create table users (active bit not null, created_at datetime(6) not null, id bigint not null auto_increment, last_login_at datetime(6), updated_at datetime(6), phone varchar(30), full_name varchar(120) not null, email varchar(150) not null, location varchar(150), password_hash varchar(255) not null, role enum ('ADMIN','AGRI_OFFICER','BUYER','FARMER','FARM_MANAGER','FARM_WORKER') not null, primary key (id)) engine=InnoDB;
create table weather_records (humidity float(53), precipitation_mm float(53), temperature_c float(53), weather_code integer, wind_speed_kmh float(53), farm_id bigint not null, id bigint not null auto_increment, recorded_at datetime(6) not null, summary varchar(120), primary key (id)) engine=InnoDB;
alter table agro_inputs add constraint uk_input_owner_name unique (owner_id, name);
create index idx_audit_time on audit_logs (created_at);
create index idx_growth_planting on crop_growth_records (planting_id);
alter table crop_varieties add constraint uk_variety unique (crop_id, name);
alter table crops add constraint UKbittkdhqpcupkm5x9m4tqj7p8 unique (name);
create index idx_pred_user on disease_predictions (user_id);
create index idx_disease_status on disease_reports (status);
create index idx_disease_field on disease_reports (field_id);
create index idx_expense_farmer_date on expenses (farmer_id, expense_date);
alter table farm_workers add constraint uk_farm_worker unique (farm_id, worker_id);
create index idx_farms_owner on farms (owner_id);
create index idx_farms_manager on farms (manager_id);
alter table fields add constraint uk_field_farm_name unique (farm_id, name);
create index idx_harvest_date on harvest_records (harvest_date);
create index idx_app_field on input_applications (field_id);
create index idx_inv_input on inventory_records (input_id);
create index idx_irr_rec_field_time on irrigation_records (field_id, irrigated_at);
create index idx_irr_sched_time on irrigation_schedules (scheduled_at);
create index idx_notif_user_read on notifications (user_id, is_read);
create index idx_order_buyer on orders (buyer_id);
create index idx_order_status on orders (status);
alter table password_reset_tokens add constraint UK71lqwbwtklmljk3qlsugr1mig unique (token);
create index idx_planting_field on planting_records (field_id);
create index idx_planting_status on planting_records (status);
create index idx_product_farmer on products (farmer_id);
create index idx_sale_farmer_date on sales (farmer_id, sale_date);
alter table sensors add constraint UKjtmi5ubif73e4o167toe05f3i unique (device_id);
create index idx_soil_field_time on soil_readings (field_id, recorded_at);
create index idx_soil_sensor_time on soil_readings (sensor_id, recorded_at);
create index idx_task_assignee on tasks (assigned_to);
create index idx_task_status on tasks (status);
create index idx_users_role on users (role);
alter table users add constraint UK6dotkott2kjsp8vw4d0m25fb7 unique (email);
create index idx_weather_farm_time on weather_records (farm_id, recorded_at);
alter table agro_inputs add constraint FK4q9s63w37jfopj2a3saei0ut3 foreign key (owner_id) references users (id);
alter table crop_growth_records add constraint FKpiobxotfn6sxyg3l01em5k0gb foreign key (planting_id) references planting_records (id);
alter table crop_growth_records add constraint FK5vu4wxbf6se4xwp08pbvewg7s foreign key (recorded_by) references users (id);
alter table crop_varieties add constraint FK1v0xiglnhppf67s2mkyp2u08h foreign key (crop_id) references crops (id);
alter table disease_predictions add constraint FKgyas13u6pduqykrpn0rss57vi foreign key (user_id) references users (id);
alter table disease_reports add constraint FKp22ryap2jd4w6coujbhrgtcff foreign key (field_id) references fields (id);
alter table disease_reports add constraint FKe8vipqnm9riru0g2sys6qkc72 foreign key (planting_id) references planting_records (id);
alter table disease_reports add constraint FKbybp15lg8knej4jug54n3jyn4 foreign key (reported_by) references users (id);
alter table disease_reports add constraint FK9no0gpckdps24fti8j1qkv2e0 foreign key (reviewed_by) references users (id);
alter table expenses add constraint FKc1f3atu4n22a5eyrj3mswg96v foreign key (farm_id) references farms (id);
alter table expenses add constraint FKtouv5x0v4q4i7k94869kkfqas foreign key (farmer_id) references users (id);
alter table farm_workers add constraint FKe2wtq40ng22fcm7ec4h2hueeb foreign key (farm_id) references farms (id);
alter table farm_workers add constraint FKg49piisgyxx10kaplkvf345yw foreign key (worker_id) references users (id);
alter table farms add constraint FKi3rs9hlnlqukb615oip9jeasw foreign key (manager_id) references users (id);
alter table farms add constraint FKs0bidbivsex2c3d47hs2c8sjl foreign key (owner_id) references users (id);
alter table fields add constraint FKomv5dbq49wptvwmnlhg4ieubh foreign key (farm_id) references farms (id);
alter table harvest_records add constraint FK5k5n91tdk4l89wyyqdk4btnn2 foreign key (planting_id) references planting_records (id);
alter table harvest_records add constraint FKdouk5cj7f8oqk3bp295tukuxu foreign key (recorded_by) references users (id);
alter table input_applications add constraint FKmpgeroog704un285mkjnykm9s foreign key (applied_by) references users (id);
alter table input_applications add constraint FKj3v6ritaosqdljqywdrljl2w foreign key (field_id) references fields (id);
alter table input_applications add constraint FKggvcdkv9c0aqimp9a08ew1gd7 foreign key (input_id) references agro_inputs (id);
alter table input_applications add constraint FK9j2njs3xe7nrfbif5kgqfw3pm foreign key (planting_id) references planting_records (id);
alter table inventory_records add constraint FKa0b3t1sqyim5huigm6d6nw2c1 foreign key (input_id) references agro_inputs (id);
alter table inventory_records add constraint FKh4atafxcomek07dsucc8u582p foreign key (recorded_by) references users (id);
alter table irrigation_records add constraint FKhd4x3f1no3spyjnlyw3bv4mdk foreign key (field_id) references fields (id);
alter table irrigation_records add constraint FKhp32npy8eiusk7mbmocdgj5aw foreign key (recorded_by) references users (id);
alter table irrigation_records add constraint FKja3uw57pnqxvcojkmvdy0ddqk foreign key (schedule_id) references irrigation_schedules (id);
alter table irrigation_schedules add constraint FKf3l8molmfjfkgyhvw7ij1spis foreign key (field_id) references fields (id);
alter table notifications add constraint FK9y21adhxn0ayjhfocscqox7bh foreign key (user_id) references users (id);
alter table orders add constraint FKhtx3insd5ge6w486omk4fnk54 foreign key (buyer_id) references users (id);
alter table orders add constraint FKkp5k52qtiygd8jkag4hayd0qg foreign key (product_id) references products (id);
alter table password_reset_tokens add constraint FKk3ndxg5xp6v7wd4gjyusp15gq foreign key (user_id) references users (id);
alter table planting_records add constraint FKi9srh14g22weyfb57ytmnwxkc foreign key (crop_id) references crops (id);
alter table planting_records add constraint FKiy5ssnm0gkcdtt78bs4m2wab0 foreign key (field_id) references fields (id);
alter table planting_records add constraint FKnsk08k0og2mhibnkfoi8puwqj foreign key (variety_id) references crop_varieties (id);
alter table products add constraint FKrh8ldn7kusub8s0oraf2dh4sj foreign key (farmer_id) references users (id);
alter table products add constraint FKn79ipkxbp4b8ft4sa74ul4mal foreign key (harvest_id) references harvest_records (id);
alter table sales add constraint FK8v8r5l9p9efupldr2vymoouui foreign key (farmer_id) references users (id);
alter table sales add constraint FKkxc13g7l4ioljxqyoo15nh051 foreign key (product_id) references products (id);
alter table sensors add constraint FKs7a1i792sthd72ktjarxo1gsq foreign key (field_id) references fields (id);
alter table soil_readings add constraint FKt5ca5fyg89rrh44psm74xc8oh foreign key (field_id) references fields (id);
alter table soil_readings add constraint FKrg01l39phh38ecmcwd8uarrln foreign key (sensor_id) references sensors (id);
alter table tasks add constraint FK2vjo8mbre3rvpbd6e7976b54m foreign key (assigned_to) references users (id);
alter table tasks add constraint FK9dgm9t7wn4w3gh57h63g712lo foreign key (created_by) references users (id);
alter table tasks add constraint FKr6qsykl0wjynylfspeop9y1wr foreign key (farm_id) references farms (id);
alter table tasks add constraint FKgykj7is2f5q345rtp7jng12by foreign key (field_id) references fields (id);
alter table treatments add constraint FKfxqmal4gxhq2jedwm0gvt9kcc foreign key (recorded_by) references users (id);
alter table treatments add constraint FK219e7vacy0v0wnf5t4blwnagg foreign key (report_id) references disease_reports (id);
alter table weather_records add constraint FKsd9htvmseivpbk2gi9vdk2opb foreign key (farm_id) references farms (id);

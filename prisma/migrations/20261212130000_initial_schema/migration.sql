-- CreateTable
CREATE TABLE `users` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(150) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(30) NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `role` ENUM('ADMIN', 'AGENT', 'MEMBER') NOT NULL DEFAULT 'MEMBER',
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `agent_profiles` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NULL,
    `agent_code` VARCHAR(50) NOT NULL,
    `full_name` VARCHAR(150) NOT NULL,
    `team_name` VARCHAR(120) NOT NULL,
    `whatsapp_number` VARCHAR(30) NOT NULL,
    `photo_url` VARCHAR(500) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `agent_profiles_user_id_key`(`user_id`),
    UNIQUE INDEX `agent_profiles_agent_code_key`(`agent_code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `member_profiles` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `referral_code` VARCHAR(32) NOT NULL,
    `referred_by_code` VARCHAR(32) NULL,
    `valid_referrals_count` INTEGER NOT NULL DEFAULT 0,
    `valid_transactions_count` INTEGER NOT NULL DEFAULT 0,
    `lottery_tickets` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `member_profiles_user_id_key`(`user_id`),
    UNIQUE INDEX `member_profiles_referral_code_key`(`referral_code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `projects` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(180) NOT NULL,
    `developer_name` VARCHAR(180) NULL,
    `location` VARCHAR(180) NOT NULL,
    `description` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `projects_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `clusters` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `project_id` INTEGER NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `uq_cluster_project_name`(`project_id`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `listings` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `listing_code` VARCHAR(60) NOT NULL,
    `project_id` INTEGER NOT NULL,
    `cluster_id` INTEGER NULL,
    `agent_id` INTEGER NOT NULL,
    `title_type` VARCHAR(180) NOT NULL,
    `type_code` VARCHAR(60) NULL,
    `property_category` VARCHAR(60) NOT NULL,
    `transaction_type` ENUM('SALE', 'RENT') NOT NULL DEFAULT 'SALE',
    `rent_period` ENUM('MONTHLY', 'YEARLY') NULL,
    `land_dimension` VARCHAR(60) NULL,
    `land_area` DECIMAL(10, 2) NULL,
    `building_area` DECIMAL(10, 2) NULL,
    `floors` INTEGER NULL,
    `bedrooms` INTEGER NULL,
    `bathrooms` INTEGER NULL,
    `facilities` JSON NULL,
    `base_price` DECIMAL(18, 2) NOT NULL,
    `min_dp` DECIMAL(18, 2) NULL,
    `price_source` VARCHAR(150) NULL,
    `is_price_confirmed` BOOLEAN NOT NULL DEFAULT false,
    `availability_status` ENUM('AVAILABLE', 'SOLD', 'RENTED') NOT NULL DEFAULT 'AVAILABLE',
    `admin_status` ENUM('DRAFT', 'APPROVED', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    `payment_methods` JSON NOT NULL,
    `installment_tenor` INTEGER NULL,
    `installment_dp` DECIMAL(18, 2) NULL,
    `is_promo` BOOLEAN NOT NULL DEFAULT false,
    `promo_details` TEXT NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `listings_listing_code_key`(`listing_code`),
    INDEX `listings_project_id_idx`(`project_id`),
    INDEX `listings_cluster_id_idx`(`cluster_id`),
    INDEX `listings_admin_status_availability_status_idx`(`admin_status`, `availability_status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `listing_photos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `listing_id` INTEGER NOT NULL,
    `photo_url` VARCHAR(500) NOT NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `listing_photos_listing_id_sort_order_idx`(`listing_id`, `sort_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `listing_highlights` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `listing_id` INTEGER NOT NULL,
    `start_date` DATE NOT NULL,
    `end_date` DATE NOT NULL,
    `sort_order` INTEGER NOT NULL DEFAULT 0,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `listing_highlights_is_active_start_date_end_date_sort_order_idx`(`is_active`, `start_date`, `end_date`, `sort_order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bank_kpr_programs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `bank_name` VARCHAR(80) NOT NULL,
    `program_name` VARCHAR(180) NOT NULL,
    `project_scope` ENUM('GENERAL', 'SPECIAL') NOT NULL DEFAULT 'GENERAL',
    `fixed_rate_percent` DECIMAL(5, 2) NOT NULL,
    `fixed_years` INTEGER NOT NULL,
    `floating_rate_percent` DECIMAL(5, 2) NOT NULL,
    `min_tenor_years` INTEGER NOT NULL,
    `max_tenor_years` INTEGER NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kpr_simulations_log` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `listing_id` INTEGER NULL,
    `bank_program_id` INTEGER NOT NULL,
    `property_price` DECIMAL(18, 2) NOT NULL,
    `dp_amount` DECIMAL(18, 2) NOT NULL,
    `tenor_years` INTEGER NOT NULL,
    `estimated_monthly_installment` DECIMAL(18, 2) NOT NULL,
    `lead_name` VARCHAR(120) NULL,
    `lead_phone` VARCHAR(30) NULL,
    `lead_consent` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `kpr_simulations_log_created_at_idx`(`created_at`),
    INDEX `kpr_simulations_log_bank_program_id_idx`(`bank_program_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `agent_rankings` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `agent_id` INTEGER NOT NULL,
    `category` ENUM('BEST_LISTING', 'BEST_UNIT', 'BEST_ACHIEVEMENT', 'BEST_SELLING') NOT NULL,
    `metric_value` DECIMAL(18, 2) NOT NULL,
    `period_label` VARCHAR(80) NOT NULL,
    `recorded_date` DATE NOT NULL,
    `created_by` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `agent_rankings_category_recorded_date_idx`(`category`, `recorded_date`),
    INDEX `agent_rankings_agent_id_idx`(`agent_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `admin_work_reports` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `report_date` DATE NOT NULL,
    `task_title` VARCHAR(180) NOT NULL,
    `status` VARCHAR(40) NOT NULL DEFAULT 'Belum dikerjakan',
    `is_completed` BOOLEAN NOT NULL DEFAULT false,
    `notes` TEXT NULL,
    `admin_id` INTEGER NOT NULL,
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `admin_work_reports_report_date_idx`(`report_date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_logs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `actor_user_id` INTEGER NOT NULL,
    `actor_role` ENUM('ADMIN', 'AGENT', 'MEMBER') NOT NULL,
    `action` VARCHAR(80) NOT NULL,
    `entity_type` VARCHAR(60) NOT NULL,
    `entity_id` VARCHAR(60) NOT NULL,
    `old_values` JSON NULL,
    `new_values` JSON NULL,
    `ip_address` VARCHAR(45) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `audit_logs_entity_type_entity_id_idx`(`entity_type`, `entity_id`),
    INDEX `audit_logs_created_at_idx`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `website_events` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `event_type` ENUM('PAGE_VIEW', 'LISTING_VIEW', 'WHATSAPP_CLICK', 'SEARCH_FILTER') NOT NULL,
    `listing_id` INTEGER NULL,
    `metadata` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `website_events_event_type_created_at_idx`(`event_type`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `agent_profiles` ADD CONSTRAINT `agent_profiles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `member_profiles` ADD CONSTRAINT `member_profiles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `clusters` ADD CONSTRAINT `clusters_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `listings` ADD CONSTRAINT `listings_project_id_fkey` FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `listings` ADD CONSTRAINT `listings_cluster_id_fkey` FOREIGN KEY (`cluster_id`) REFERENCES `clusters`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `listings` ADD CONSTRAINT `listings_agent_id_fkey` FOREIGN KEY (`agent_id`) REFERENCES `agent_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `listing_photos` ADD CONSTRAINT `listing_photos_listing_id_fkey` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `listing_highlights` ADD CONSTRAINT `listing_highlights_listing_id_fkey` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kpr_simulations_log` ADD CONSTRAINT `kpr_simulations_log_listing_id_fkey` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kpr_simulations_log` ADD CONSTRAINT `kpr_simulations_log_bank_program_id_fkey` FOREIGN KEY (`bank_program_id`) REFERENCES `bank_kpr_programs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `agent_rankings` ADD CONSTRAINT `agent_rankings_agent_id_fkey` FOREIGN KEY (`agent_id`) REFERENCES `agent_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `agent_rankings` ADD CONSTRAINT `agent_rankings_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `admin_work_reports` ADD CONSTRAINT `admin_work_reports_admin_id_fkey` FOREIGN KEY (`admin_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_actor_user_id_fkey` FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `website_events` ADD CONSTRAINT `website_events_listing_id_fkey` FOREIGN KEY (`listing_id`) REFERENCES `listings`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

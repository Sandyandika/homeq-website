-- CreateTable
CREATE TABLE `reward_transactions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `member_profile_id` INTEGER NOT NULL,
    `amount` DECIMAL(18, 2) NOT NULL,
    `description` VARCHAR(500) NULL,
    `status` ENUM('PENDING', 'VALID', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `validated_at` DATETIME(3) NULL,
    `validated_by_id` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `reward_transactions_member_profile_id_status_idx`(`member_profile_id`, `status`),
    INDEX `reward_transactions_created_at_idx`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AlterTable
ALTER TABLE `member_profiles` ADD COLUMN `referral_counted_at` DATETIME(3) NULL;

-- Clear legacy counters that were incremented on referral registration without a valid transaction.
UPDATE `member_profiles`
SET `valid_referrals_count` = 0,
    `valid_transactions_count` = 0,
    `lottery_tickets` = 0;

-- AddForeignKey
ALTER TABLE `reward_transactions` ADD CONSTRAINT `reward_transactions_member_profile_id_fkey` FOREIGN KEY (`member_profile_id`) REFERENCES `member_profiles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reward_transactions` ADD CONSTRAINT `reward_transactions_validated_by_id_fkey` FOREIGN KEY (`validated_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

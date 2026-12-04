-- MySQL 8 · Generated from frozen initial entity metadata. Prefer npm run migration:run.
SET NAMES utf8mb4;

CREATE TABLE `users` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `email` varchar(190) NOT NULL, `name` varchar(100) NOT NULL, `passwordHash` varchar(255) NOT NULL, `role` varchar(16) NOT NULL DEFAULT 'USER', `locked` tinyint NOT NULL DEFAULT 0, `emailVerified` tinyint NOT NULL DEFAULT 0, `avatarId` varchar(36) NULL, `preferences` json NULL, UNIQUE INDEX `IDX_97672ac88f789774dd47f7c8be` (`email`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `sessions` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `userId` varchar(255) NOT NULL, `refreshHash` varchar(64) NOT NULL, `expiresAt` datetime NOT NULL, `revoked` tinyint NOT NULL DEFAULT 0, `userAgent` varchar(200) NOT NULL DEFAULT '', `ip` varchar(64) NOT NULL DEFAULT '', INDEX `IDX_57de40bc620f456c7311aa3a1e` (`userId`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `security_tokens` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `userId` varchar(255) NOT NULL, `tokenHash` varchar(64) NOT NULL, `purpose` varchar(16) NOT NULL, `expiresAt` datetime NOT NULL, `used` tinyint NOT NULL DEFAULT 0, UNIQUE INDEX `IDX_8554284d4966ac629ade106e14` (`tokenHash`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `accounts` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `userId` varchar(255) NOT NULL, `name` varchar(100) NOT NULL, `type` varchar(20) NOT NULL DEFAULT 'CASH', `currency` varchar(3) NOT NULL DEFAULT 'VND', `initialBalance` decimal(18,2) NOT NULL DEFAULT '0.00', `balance` decimal(18,2) NOT NULL DEFAULT '0.00', `overdraft` tinyint NOT NULL DEFAULT 0, `status` varchar(16) NOT NULL DEFAULT 'ACTIVE', `color` varchar(7) NOT NULL DEFAULT '#16A34A', `description` varchar(500) NOT NULL DEFAULT '', INDEX `IDX_3aa23c0a6d107393e8b40e3e2a` (`userId`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `categories` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `userId` varchar(36) NULL, `name` varchar(100) NOT NULL, `type` varchar(10) NOT NULL, `parentId` varchar(36) NULL, `active` tinyint NOT NULL DEFAULT 1, `color` varchar(7) NOT NULL DEFAULT '#16A34A', `icon` varchar(40) NOT NULL DEFAULT 'category', INDEX `IDX_13e8b2a21988bec6fdcbb1fa74` (`userId`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `transactions` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `userId` varchar(255) NOT NULL, `accountId` varchar(255) NOT NULL, `destinationId` varchar(36) NULL, `categoryId` varchar(36) NULL, `type` varchar(10) NOT NULL, `amount` decimal(18,2) NOT NULL DEFAULT '0.00', `currency` varchar(3) NOT NULL DEFAULT 'VND', `date` date NOT NULL, `description` varchar(500) NOT NULL, `merchant` varchar(150) NOT NULL DEFAULT '', `location` varchar(100) NOT NULL DEFAULT '', `paymentMethod` varchar(30) NOT NULL DEFAULT 'OTHER', `tags` json NULL, `originalId` varchar(36) NULL, `receiptId` varchar(36) NULL, `idempotencyKey` varchar(100) NULL, `fingerprint` varchar(64) NULL, `deleted` tinyint NOT NULL DEFAULT 0, `analyzedAt` datetime NULL, UNIQUE INDEX `IDX_84be81bbd2ea1bf8fd87731567` (`userId`, `idempotencyKey`), INDEX `IDX_31c0fafe7c59f688d0e7e7e322` (`userId`, `date`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `expense_groups` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `name` varchar(100) NOT NULL, `description` varchar(500) NOT NULL DEFAULT '', `closed` tinyint NOT NULL DEFAULT 0, `approvalRequired` tinyint NOT NULL DEFAULT 0, `spendingLimit` decimal(18,2) NULL, PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `group_members` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `groupId` varchar(255) NOT NULL, `userId` varchar(255) NOT NULL, `role` varchar(10) NOT NULL DEFAULT 'MEMBER', `active` tinyint NOT NULL DEFAULT 1, UNIQUE INDEX `IDX_53f644f66a416c1542b743c029` (`groupId`, `userId`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `invitations` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `groupId` varchar(255) NOT NULL, `email` varchar(190) NOT NULL, `invitedBy` varchar(255) NOT NULL, `tokenHash` varchar(64) NOT NULL, `expiresAt` datetime NOT NULL, `status` varchar(16) NOT NULL DEFAULT 'PENDING', UNIQUE INDEX `IDX_a6eb6f2543de8a5a4c148b32a1` (`tokenHash`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `group_expenses` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `idempotencyKey` varchar(100) NOT NULL, `fingerprint` varchar(64) NOT NULL, `groupId` varchar(255) NOT NULL, `payerId` varchar(255) NOT NULL, `createdBy` varchar(255) NOT NULL, `amount` decimal(18,2) NOT NULL DEFAULT '0.00', `description` varchar(500) NOT NULL, `date` date NOT NULL, `method` varchar(16) NOT NULL, `categoryId` varchar(36) NULL, `status` varchar(16) NOT NULL DEFAULT 'APPROVED', UNIQUE INDEX `IDX_40b562ee26ce41fb386b5dd1ea` (`groupId`, `idempotencyKey`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `expense_splits` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `expenseId` varchar(255) NOT NULL, `userId` varchar(255) NOT NULL, `amount` decimal(18,2) NOT NULL DEFAULT '0.00', UNIQUE INDEX `IDX_29edfd6fe9bab8c23499628269` (`expenseId`, `userId`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `debts` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `expenseId` varchar(255) NOT NULL, `groupId` varchar(255) NOT NULL, `debtorId` varchar(255) NOT NULL, `creditorId` varchar(255) NOT NULL, `amount` decimal(18,2) NOT NULL DEFAULT '0.00', `remaining` decimal(18,2) NOT NULL DEFAULT '0.00', UNIQUE INDEX `IDX_40ca1470c92192882f1d8b86cd` (`expenseId`, `debtorId`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `settlements` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `idempotencyKey` varchar(100) NOT NULL, `debtId` varchar(255) NOT NULL, `amount` decimal(18,2) NOT NULL DEFAULT '0.00', `status` varchar(16) NOT NULL DEFAULT 'SUBMITTED', `note` varchar(500) NOT NULL DEFAULT '', UNIQUE INDEX `IDX_bd2bf63827d58930ba2e0aab20` (`debtId`, `idempotencyKey`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `budgets` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `userId` varchar(255) NOT NULL, `categoryId` varchar(36) NULL, `groupId` varchar(36) NULL, `name` varchar(100) NOT NULL, `amount` decimal(18,2) NOT NULL DEFAULT '0.00', `startDate` date NOT NULL, `endDate` date NOT NULL, `thresholds` json NOT NULL, `active` tinyint NOT NULL DEFAULT 1, INDEX `IDX_a31e0ced22c5e4f3f616bdecfd` (`userId`, `startDate`, `endDate`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `alerts` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `userId` varchar(255) NOT NULL, `type` varchar(40) NOT NULL, `severity` varchar(12) NOT NULL, `status` varchar(20) NOT NULL DEFAULT 'NEW', `description` varchar(500) NOT NULL, `dedupeKey` varchar(190) NOT NULL, `transactionId` varchar(36) NULL, `budgetId` varchar(36) NULL, `adminVisible` tinyint NOT NULL DEFAULT 0, `assignedTo` varchar(36) NULL, `resolutionNote` varchar(1000) NOT NULL DEFAULT '', `history` json NULL, INDEX `IDX_f2678f7b11e5128abbbc451190` (`userId`), UNIQUE INDEX `IDX_d462ef6348dab8d4a1ad69a144` (`dedupeKey`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `recurring_rules` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `userId` varchar(255) NOT NULL, `accountId` varchar(255) NOT NULL, `categoryId` varchar(36) NULL, `type` varchar(10) NOT NULL, `amount` decimal(18,2) NOT NULL DEFAULT '0.00', `description` varchar(500) NOT NULL, `frequency` varchar(10) NOT NULL, `interval` int NOT NULL DEFAULT '1', `startDate` date NOT NULL, `nextDate` date NOT NULL, `endDate` date NULL, `active` tinyint NOT NULL DEFAULT 1, INDEX `IDX_71df27ebc5aca170edbc2e84b4` (`userId`), INDEX `IDX_938a5bb009d1163ddd0b3642d2` (`nextDate`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `recurring_executions` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `ruleId` varchar(255) NOT NULL, `dueDate` date NOT NULL, `transactionId` varchar(255) NOT NULL, UNIQUE INDEX `IDX_67685a1b3ba04d46f3de391c78` (`ruleId`, `dueDate`), UNIQUE INDEX `IDX_376c9557f1da5b37c58b1f4242` (`transactionId`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `saving_goals` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `userId` varchar(255) NOT NULL, `name` varchar(100) NOT NULL, `targetAmount` decimal(18,2) NOT NULL DEFAULT '0.00', `currentAmount` decimal(18,2) NOT NULL DEFAULT '0.00', `targetDate` date NOT NULL, `priority` varchar(10) NOT NULL DEFAULT 'MEDIUM', `status` varchar(16) NOT NULL DEFAULT 'ACTIVE', INDEX `IDX_7a034e565511204ca32cafadbb` (`userId`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `goal_contributions` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `idempotencyKey` varchar(100) NOT NULL, `goalId` varchar(255) NOT NULL, `accountId` varchar(255) NOT NULL, `amount` decimal(18,2) NOT NULL DEFAULT '0.00', `type` varchar(12) NOT NULL, UNIQUE INDEX `IDX_655f2a4cb2fa2eafd0aa8c9f52` (`goalId`, `idempotencyKey`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `notifications` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `userId` varchar(255) NOT NULL, `title` varchar(150) NOT NULL, `message` text NOT NULL, `type` varchar(40) NOT NULL, `dedupeKey` varchar(190) NOT NULL, `read` tinyint NOT NULL DEFAULT 0, `emailRequired` tinyint NOT NULL DEFAULT 0, `emailSentAt` datetime NULL, `emailAttempts` int NOT NULL DEFAULT '0', `emailNextAttemptAt` datetime NULL, INDEX `IDX_b055cfdba5009facbb972837dd` (`userId`, `read`, `createdAt`), UNIQUE INDEX `IDX_4e652c0d7bd0781daccfea1e11` (`dedupeKey`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `attachments` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `userId` varchar(255) NOT NULL, `filename` varchar(100) NOT NULL, `originalName` varchar(100) NOT NULL, `mime` varchar(30) NOT NULL, `size` int NOT NULL, PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `audit_logs` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `actorId` varchar(36) NULL, `action` varchar(60) NOT NULL, `entityType` varchar(50) NOT NULL, `entityId` varchar(36) NULL, `beforeData` json NULL, `afterData` json NULL, `ip` varchar(64) NOT NULL DEFAULT '', `userAgent` varchar(200) NOT NULL DEFAULT '', INDEX `IDX_2dc33f7f3c22e2e7badafca1d1` (`actorId`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

CREATE TABLE `system_settings` (`id` varchar(36) NOT NULL, `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updatedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), `key` varchar(100) NOT NULL, `value` json NOT NULL, UNIQUE INDEX `IDX_b1b5bc664526d375c94ce9ad43` (`key`), PRIMARY KEY (`id`)) ENGINE=InnoDB;

ALTER TABLE `sessions` ADD CONSTRAINT `FK_57de40bc620f456c7311aa3a1e6` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `security_tokens` ADD CONSTRAINT `FK_624c6ef3a906343f959456b1f52` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE `accounts` ADD CONSTRAINT `FK_3aa23c0a6d107393e8b40e3e2a6` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `categories` ADD CONSTRAINT `FK_13e8b2a21988bec6fdcbb1fa741` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `categories` ADD CONSTRAINT `FK_9a6f051e66982b5f0318981bcaa` FOREIGN KEY (`parentId`) REFERENCES `categories`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `transactions` ADD CONSTRAINT `FK_6bb58f2b6e30cb51a6504599f41` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `transactions` ADD CONSTRAINT `FK_26d8aec71ae9efbe468043cd2b9` FOREIGN KEY (`accountId`) REFERENCES `accounts`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `transactions` ADD CONSTRAINT `FK_8b43bb7b5511e7dcea5ffabde90` FOREIGN KEY (`destinationId`) REFERENCES `accounts`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `transactions` ADD CONSTRAINT `FK_86e965e74f9cc66149cf6c90f64` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `transactions` ADD CONSTRAINT `FK_5d4f0d4996f3bad0b1dde82a9e7` FOREIGN KEY (`originalId`) REFERENCES `transactions`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `group_members` ADD CONSTRAINT `FK_1aa8d31831c3126947e7a713c2b` FOREIGN KEY (`groupId`) REFERENCES `expense_groups`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `group_members` ADD CONSTRAINT `FK_fdef099303bcf0ffd9a4a7b18f5` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `invitations` ADD CONSTRAINT `FK_a704d320fc52f862c40d7787d69` FOREIGN KEY (`groupId`) REFERENCES `expense_groups`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `invitations` ADD CONSTRAINT `FK_b6c9f56adddc26272a8d8643f59` FOREIGN KEY (`invitedBy`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `group_expenses` ADD CONSTRAINT `FK_425d21da741602807098a670c87` FOREIGN KEY (`groupId`) REFERENCES `expense_groups`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `group_expenses` ADD CONSTRAINT `FK_48f427de47ad0e3ba39ebf1d9bb` FOREIGN KEY (`payerId`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `group_expenses` ADD CONSTRAINT `FK_762b3e3d3b31cedaa410dfee41b` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `group_expenses` ADD CONSTRAINT `FK_af00e2f76b843b87f4d2705bd33` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `expense_splits` ADD CONSTRAINT `FK_b95401b116d51927deee62ccfeb` FOREIGN KEY (`expenseId`) REFERENCES `group_expenses`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `expense_splits` ADD CONSTRAINT `FK_8b3ce1352fae50d1648c39e56ca` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `debts` ADD CONSTRAINT `FK_2d6f08e9be5a17a52cf18831e91` FOREIGN KEY (`expenseId`) REFERENCES `group_expenses`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `debts` ADD CONSTRAINT `FK_7ab00843ff39ec904e6d305fa57` FOREIGN KEY (`groupId`) REFERENCES `expense_groups`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `debts` ADD CONSTRAINT `FK_1e071a0015c29c45f4dfaafb778` FOREIGN KEY (`debtorId`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `debts` ADD CONSTRAINT `FK_a233f083caa767b8ac708d9fc4a` FOREIGN KEY (`creditorId`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `settlements` ADD CONSTRAINT `FK_7a8fd1807120e075c1402f67ea5` FOREIGN KEY (`debtId`) REFERENCES `debts`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `budgets` ADD CONSTRAINT `FK_27e688ddf1ff3893b43065899f9` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `budgets` ADD CONSTRAINT `FK_3ece6e1292b7a86ba82145775a7` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `budgets` ADD CONSTRAINT `FK_ed712895493adc57d592a1b468c` FOREIGN KEY (`groupId`) REFERENCES `expense_groups`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `alerts` ADD CONSTRAINT `FK_f2678f7b11e5128abbbc4511906` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `alerts` ADD CONSTRAINT `FK_1617399250063696d897fceb325` FOREIGN KEY (`transactionId`) REFERENCES `transactions`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `alerts` ADD CONSTRAINT `FK_952fd7e8ddf7c466a5147621cc4` FOREIGN KEY (`budgetId`) REFERENCES `budgets`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `alerts` ADD CONSTRAINT `FK_8875c100f2c2be722f157d88bba` FOREIGN KEY (`assignedTo`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `recurring_rules` ADD CONSTRAINT `FK_71df27ebc5aca170edbc2e84b4b` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `recurring_rules` ADD CONSTRAINT `FK_09eb547dec35cfb2b8959b931d6` FOREIGN KEY (`accountId`) REFERENCES `accounts`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `recurring_rules` ADD CONSTRAINT `FK_58453c7044d0b990f1a23d88be9` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `recurring_executions` ADD CONSTRAINT `FK_4fe2816acbe955a28bad54240d3` FOREIGN KEY (`ruleId`) REFERENCES `recurring_rules`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `recurring_executions` ADD CONSTRAINT `FK_376c9557f1da5b37c58b1f4242c` FOREIGN KEY (`transactionId`) REFERENCES `transactions`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `saving_goals` ADD CONSTRAINT `FK_7a034e565511204ca32cafadbb8` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `goal_contributions` ADD CONSTRAINT `FK_e112aa3187037cdbcba9b4eb7b7` FOREIGN KEY (`goalId`) REFERENCES `saving_goals`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `goal_contributions` ADD CONSTRAINT `FK_1fbbe16a0601ac9ab4f59e32f54` FOREIGN KEY (`accountId`) REFERENCES `accounts`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `notifications` ADD CONSTRAINT `FK_692a909ee0fa9383e7859f9b406` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `attachments` ADD CONSTRAINT `FK_35138b11d46d53c48ed932afa47` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE `audit_logs` ADD CONSTRAINT `FK_2dc33f7f3c22e2e7badafca1d12` FOREIGN KEY (`actorId`) REFERENCES `users`(`id`) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- Financial constraints migration
ALTER TABLE transactions ADD CONSTRAINT FK_transaction_receipt FOREIGN KEY (receiptId) REFERENCES attachments(id);
ALTER TABLE users ADD CONSTRAINT FK_user_avatar FOREIGN KEY (avatarId) REFERENCES attachments(id);
ALTER TABLE transactions ADD CONSTRAINT CK_transactions_amount CHECK (amount > 0);
ALTER TABLE group_expenses ADD CONSTRAINT CK_group_expenses_amount CHECK (amount > 0);
ALTER TABLE debts ADD CONSTRAINT CK_debts_amount CHECK (amount > 0);
ALTER TABLE settlements ADD CONSTRAINT CK_settlements_amount CHECK (amount > 0);
ALTER TABLE budgets ADD CONSTRAINT CK_budgets_amount CHECK (amount > 0);
ALTER TABLE recurring_rules ADD CONSTRAINT CK_recurring_rules_amount CHECK (amount > 0);
ALTER TABLE goal_contributions ADD CONSTRAINT CK_goal_contributions_amount CHECK (amount > 0);
ALTER TABLE debts ADD CONSTRAINT CK_debt_remaining CHECK (remaining >= 0 AND remaining <= amount);
ALTER TABLE accounts ADD CONSTRAINT CK_account_balance CHECK ((overdraft = 1 OR balance >= 0) AND initialBalance >= 0);
ALTER TABLE budgets ADD CONSTRAINT CK_budget_dates CHECK (endDate >= startDate);
ALTER TABLE saving_goals ADD CONSTRAINT CK_goal_amounts CHECK (targetAmount > 0 AND currentAmount >= 0);

-- Notification archive migration
ALTER TABLE notifications ADD COLUMN deleted tinyint NOT NULL DEFAULT 0;

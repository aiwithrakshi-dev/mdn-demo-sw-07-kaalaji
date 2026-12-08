CREATE TABLE `alert_steps` (
	`id` int AUTO_INCREMENT NOT NULL,
	`alertId` int NOT NULL,
	`familyId` int NOT NULL,
	`step` int NOT NULL,
	`recipientName` varchar(160) NOT NULL,
	`recipientRole` varchar(64) NOT NULL,
	`channel` varchar(32) NOT NULL DEFAULT 'push',
	`sentAt` timestamp,
	`acknowledgedAt` timestamp,
	CONSTRAINT `alert_steps_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `alerts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`familyId` int NOT NULL,
	`seniorId` int NOT NULL,
	`level` enum('urgent','high','watch') NOT NULL,
	`kind` varchar(48) NOT NULL,
	`sourceRef` varchar(64),
	`summary` text NOT NULL,
	`status` enum('open','acknowledged','resolved') NOT NULL DEFAULT 'open',
	`acknowledgedAt` timestamp,
	`resolvedNote` text,
	`resolvedBy` varchar(120),
	`resolvedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `alerts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `audit_log` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`familyId` int,
	`action` varchar(80) NOT NULL,
	`entity` varchar(64) NOT NULL,
	`entityId` varchar(64),
	`meta` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `bookings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`familyId` int NOT NULL,
	`needId` int,
	`vendorId` int NOT NULL,
	`seniorId` int NOT NULL,
	`slotStart` timestamp NOT NULL,
	`slotEnd` timestamp NOT NULL,
	`status` enum('requested','accepted','declined','completed','cancelled') NOT NULL DEFAULT 'requested',
	`priceShown` int NOT NULL DEFAULT 0,
	`visitNote` text,
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `bookings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `call_scripts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`language` varchar(8) NOT NULL,
	`version` int NOT NULL DEFAULT 1,
	`steps` json,
	`acknowledgements` json,
	`status` varchar(24) NOT NULL DEFAULT 'approved',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `call_scripts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `calls` (
	`id` int AUTO_INCREMENT NOT NULL,
	`familyId` int NOT NULL,
	`seniorId` int NOT NULL,
	`kind` varchar(32) NOT NULL DEFAULT 'check_in',
	`scheduledAt` timestamp NOT NULL,
	`attempts` int NOT NULL DEFAULT 1,
	`status` enum('ringing','in_progress','answered','missed','declined','failed','paused') NOT NULL DEFAULT 'ringing',
	`startedAt` timestamp,
	`endedAt` timestamp,
	`transcript` json,
	`language` varchar(8) NOT NULL DEFAULT 'en',
	`engine` varchar(32) NOT NULL DEFAULT 'simulator',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `calls_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `checkins` (
	`id` int AUTO_INCREMENT NOT NULL,
	`familyId` int NOT NULL,
	`seniorId` int NOT NULL,
	`callId` int NOT NULL,
	`day` varchar(10) NOT NULL,
	`mood` enum('good','okay','low','unknown') NOT NULL DEFAULT 'unknown',
	`moodReasonWords` text,
	`sleep` varchar(16) NOT NULL DEFAULT 'unknown',
	`food` varchar(16) NOT NULL DEFAULT 'unknown',
	`problems` json,
	`needs` json,
	`messageForFamily` text,
	`redFlags` json,
	`extraction` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `checkins_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `dose_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`familyId` int NOT NULL,
	`seniorId` int NOT NULL,
	`medicineId` int NOT NULL,
	`scheduledAt` timestamp NOT NULL,
	`status` enum('taken','missed','unsure') NOT NULL,
	`source` varchar(32) NOT NULL DEFAULT 'call',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `dose_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `families` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(160) NOT NULL,
	`plan` varchar(64) NOT NULL DEFAULT 'Care Together',
	`coordinatorId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `families_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `integrations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`kind` varchar(32) NOT NULL,
	`mode` varchar(16) NOT NULL DEFAULT 'simulated',
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `integrations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `invites` (
	`id` int AUTO_INCREMENT NOT NULL,
	`familyId` int NOT NULL,
	`email` varchar(320) NOT NULL,
	`role` enum('admin','member') NOT NULL DEFAULT 'member',
	`token` varchar(64) NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`acceptedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `invites_id` PRIMARY KEY(`id`),
	CONSTRAINT `invites_token_unique` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE `medicines` (
	`id` int AUTO_INCREMENT NOT NULL,
	`familyId` int NOT NULL,
	`seniorId` int NOT NULL,
	`name` varchar(160) NOT NULL,
	`strength` varchar(80) NOT NULL DEFAULT '',
	`instructions` varchar(255) NOT NULL DEFAULT '',
	`times` json NOT NULL,
	`startDate` varchar(10) NOT NULL,
	`endDate` varchar(10),
	`prescriber` varchar(160) NOT NULL DEFAULT '',
	`critical` boolean NOT NULL DEFAULT false,
	`stockCount` int NOT NULL DEFAULT 30,
	`refillThreshold` int NOT NULL DEFAULT 7,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `medicines_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `memberships` (
	`id` int AUTO_INCREMENT NOT NULL,
	`familyId` int NOT NULL,
	`userId` int NOT NULL,
	`role` enum('admin','member') NOT NULL DEFAULT 'member',
	`relationship` varchar(64) NOT NULL DEFAULT 'Child',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `memberships_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `messages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`familyId` int NOT NULL,
	`seniorId` int NOT NULL,
	`direction` enum('from_senior','to_senior') NOT NULL,
	`body` text NOT NULL,
	`authorName` varchar(120) NOT NULL DEFAULT '',
	`heardAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `needs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`familyId` int NOT NULL,
	`seniorId` int NOT NULL,
	`kind` varchar(32) NOT NULL,
	`details` text,
	`requestedBy` varchar(120) NOT NULL DEFAULT 'Senior',
	`status` enum('open','booked','done','cancelled') NOT NULL DEFAULT 'open',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `needs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`familyId` int NOT NULL,
	`seniorId` int NOT NULL,
	`author` varchar(120) NOT NULL,
	`body` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`familyId` int,
	`userId` int,
	`title` varchar(200) NOT NULL,
	`body` text NOT NULL,
	`readAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `password_resets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`token` varchar(64) NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`usedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `password_resets_id` PRIMARY KEY(`id`),
	CONSTRAINT `password_resets_token_unique` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE `red_flag_phrases` (
	`id` int AUTO_INCREMENT NOT NULL,
	`language` varchar(8) NOT NULL,
	`phrase` varchar(160) NOT NULL,
	`level` varchar(16) NOT NULL DEFAULT 'urgent',
	CONSTRAINT `red_flag_phrases_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `senior_consents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`seniorId` int NOT NULL,
	`familyId` int NOT NULL,
	`scopes` json NOT NULL,
	`givenBy` varchar(64) NOT NULL DEFAULT 'senior',
	`evidence` text,
	`givenAt` timestamp NOT NULL DEFAULT (now()),
	`withdrawnAt` timestamp,
	CONSTRAINT `senior_consents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `seniors` (
	`id` int AUTO_INCREMENT NOT NULL,
	`familyId` int NOT NULL,
	`slug` varchar(80) NOT NULL,
	`preferredName` varchar(120) NOT NULL,
	`fullName` varchar(160) NOT NULL,
	`age` int NOT NULL DEFAULT 70,
	`language` varchar(8) NOT NULL DEFAULT 'kn',
	`phone` varchar(40) NOT NULL DEFAULT '',
	`area` varchar(120) NOT NULL DEFAULT '',
	`address` text,
	`callWindow` json,
	`callsPausedUntil` timestamp,
	`emergencyContacts` json,
	`doctorContacts` json,
	`healthNotes` text,
	`status` varchar(24) NOT NULL DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `seniors_id` PRIMARY KEY(`id`),
	CONSTRAINT `seniors_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`tokenHash` varchar(128) NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `sessions_tokenHash_unique` UNIQUE(`tokenHash`)
);
--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`familyId` int NOT NULL,
	`coordinatorId` int NOT NULL,
	`title` varchar(200) NOT NULL,
	`dueAt` timestamp NOT NULL,
	`doneAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `tasks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(320) NOT NULL,
	`name` varchar(160) NOT NULL,
	`passwordHash` varchar(255) NOT NULL,
	`platformRole` enum('family','coordinator','coordinator_lead','vendor','admin') NOT NULL DEFAULT 'family',
	`timeZone` varchar(64) NOT NULL DEFAULT 'Asia/Kolkata',
	`language` varchar(8) NOT NULL DEFAULT 'en',
	`failedLogins` int NOT NULL DEFAULT 0,
	`lockedUntil` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `vendor_users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`vendorId` int NOT NULL,
	`userId` int NOT NULL,
	CONSTRAINT `vendor_users_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `vendors` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(160) NOT NULL,
	`kind` varchar(32) NOT NULL,
	`areas` json,
	`verified` boolean NOT NULL DEFAULT false,
	`verificationDocs` varchar(255) NOT NULL DEFAULT '',
	`priceList` json,
	`contact` varchar(80) NOT NULL DEFAULT '',
	`ratingInternal` int NOT NULL DEFAULT 4,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `vendors_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `weekly_reports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`familyId` int NOT NULL,
	`seniorId` int NOT NULL,
	`weekStart` varchar(10) NOT NULL,
	`weekEnd` varchar(10) NOT NULL,
	`content` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `weekly_reports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `steps_alert_idx` ON `alert_steps` (`alertId`);--> statement-breakpoint
CREATE INDEX `alerts_family_idx` ON `alerts` (`familyId`);--> statement-breakpoint
CREATE INDEX `alerts_status_idx` ON `alerts` (`status`);--> statement-breakpoint
CREATE INDEX `bookings_family_idx` ON `bookings` (`familyId`);--> statement-breakpoint
CREATE INDEX `bookings_vendor_idx` ON `bookings` (`vendorId`);--> statement-breakpoint
CREATE INDEX `calls_senior_idx` ON `calls` (`seniorId`);--> statement-breakpoint
CREATE INDEX `calls_family_idx` ON `calls` (`familyId`);--> statement-breakpoint
CREATE INDEX `checkins_senior_day_idx` ON `checkins` (`seniorId`,`day`);--> statement-breakpoint
CREATE INDEX `doses_senior_idx` ON `dose_events` (`seniorId`);--> statement-breakpoint
CREATE INDEX `doses_medicine_idx` ON `dose_events` (`medicineId`);--> statement-breakpoint
CREATE INDEX `medicines_senior_idx` ON `medicines` (`seniorId`);--> statement-breakpoint
CREATE INDEX `memberships_family_idx` ON `memberships` (`familyId`);--> statement-breakpoint
CREATE INDEX `memberships_user_idx` ON `memberships` (`userId`);--> statement-breakpoint
CREATE INDEX `messages_senior_idx` ON `messages` (`seniorId`);--> statement-breakpoint
CREATE INDEX `needs_family_idx` ON `needs` (`familyId`);--> statement-breakpoint
CREATE INDEX `notes_senior_idx` ON `notes` (`seniorId`);--> statement-breakpoint
CREATE INDEX `notifications_user_idx` ON `notifications` (`userId`);--> statement-breakpoint
CREATE INDEX `consents_senior_idx` ON `senior_consents` (`seniorId`);--> statement-breakpoint
CREATE INDEX `seniors_family_idx` ON `seniors` (`familyId`);--> statement-breakpoint
CREATE INDEX `tasks_coordinator_idx` ON `tasks` (`coordinatorId`);--> statement-breakpoint
CREATE INDEX `vendor_users_user_idx` ON `vendor_users` (`userId`);--> statement-breakpoint
CREATE INDEX `reports_family_idx` ON `weekly_reports` (`familyId`);
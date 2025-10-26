CREATE TABLE `alerts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`patientId` int NOT NULL,
	`deviceId` int NOT NULL,
	`vitalType` enum('heartRate','bloodPressure','temperature','spO2') NOT NULL,
	`alertType` enum('high','low','critical') NOT NULL,
	`value` varchar(100) NOT NULL,
	`message` text NOT NULL,
	`isResolved` boolean NOT NULL DEFAULT false,
	`resolvedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `alerts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `devices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`deviceId` varchar(255) NOT NULL,
	`deviceName` varchar(255) NOT NULL,
	`deviceType` varchar(100) NOT NULL DEFAULT 'Vital Watch',
	`firmwareVersion` varchar(50),
	`batteryLevel` int DEFAULT 100,
	`connectionStatus` enum('connected','disconnected','pairing') NOT NULL DEFAULT 'disconnected',
	`lastConnected` timestamp,
	`patientId` int,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `devices_id` PRIMARY KEY(`id`),
	CONSTRAINT `devices_deviceId_unique` UNIQUE(`deviceId`)
);
--> statement-breakpoint
CREATE TABLE `patients` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`age` int,
	`gender` enum('male','female','other'),
	`email` varchar(320),
	`phone` varchar(50),
	`address` text,
	`medicalHistory` text,
	`status` enum('active','inactive','critical') NOT NULL DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `patients_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `vitals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`deviceId` int NOT NULL,
	`patientId` int,
	`vitalType` enum('heartRate','bloodPressure','temperature','spO2','steps','calories') NOT NULL,
	`value` varchar(100) NOT NULL,
	`unit` varchar(50),
	`timestamp` timestamp NOT NULL DEFAULT (now()),
	`deviceBattery` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `vitals_id` PRIMARY KEY(`id`)
);

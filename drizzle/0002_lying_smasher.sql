CREATE TABLE `ecgReports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`patientId` int NOT NULL,
	`deviceId` int NOT NULL,
	`ecgData` text NOT NULL,
	`heartRate` int,
	`duration` int,
	`timestamp` timestamp NOT NULL DEFAULT (now()),
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ecgReports_id` PRIMARY KEY(`id`)
);

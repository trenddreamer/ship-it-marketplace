CREATE TABLE `collection_points` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`vendor_id` integer NOT NULL,
	`name` text NOT NULL,
	`place` text NOT NULL,
	`day_of_week` text NOT NULL,
	`stopped_on` text,
	FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `collection_points_vendor_id_idx` ON `collection_points` (`vendor_id`);--> statement-breakpoint
ALTER TABLE `vendors` ADD `delivers` integer DEFAULT true NOT NULL;
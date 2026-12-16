CREATE TABLE `participation` (
	`digest` text PRIMARY KEY NOT NULL,
	`joined` integer NOT NULL,
	`demo` integer DEFAULT 0 NOT NULL,
	`first_photo` integer,
	`exported` integer DEFAULT 0 NOT NULL,
	`reused` integer DEFAULT 0 NOT NULL,
	`cleanup` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `participation_joined` ON `participation` (`joined`);
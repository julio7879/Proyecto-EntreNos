CREATE TABLE `seguimientos_cuenta` (
	`psicologo_id` text NOT NULL,
	`cuenta_id` text NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	PRIMARY KEY(`psicologo_id`, `cuenta_id`),
	FOREIGN KEY (`psicologo_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`cuenta_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `seguimientos_cuenta_cuenta` ON `seguimientos_cuenta` (`cuenta_id`);
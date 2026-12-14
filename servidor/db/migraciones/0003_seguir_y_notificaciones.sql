CREATE TABLE `notificaciones` (
	`id` text PRIMARY KEY NOT NULL,
	`usuario_id` text NOT NULL,
	`tipo` text NOT NULL,
	`clave` text,
	`texto` text NOT NULL,
	`enlace` text NOT NULL,
	`cantidad` integer DEFAULT 1 NOT NULL,
	`leida` integer DEFAULT false NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `notificaciones_usuario_fecha` ON `notificaciones` (`usuario_id`,`creado_en`);--> statement-breakpoint
CREATE INDEX `notificaciones_usuario_clave` ON `notificaciones` (`usuario_id`,`clave`);--> statement-breakpoint
CREATE TABLE `seguimientos` (
	`seguidor_id` text NOT NULL,
	`psicologo_id` text NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	PRIMARY KEY(`seguidor_id`, `psicologo_id`),
	FOREIGN KEY (`seguidor_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`psicologo_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `seguimientos_psicologo` ON `seguimientos` (`psicologo_id`);
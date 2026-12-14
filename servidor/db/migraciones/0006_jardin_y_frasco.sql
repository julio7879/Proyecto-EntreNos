CREATE TABLE `gotas` (
	`id` text PRIMARY KEY NOT NULL,
	`usuario_id` text NOT NULL,
	`origen` text NOT NULL,
	`foro_id` text,
	`referencia` text NOT NULL,
	`dia` text NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`foro_id`) REFERENCES `foros`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `gotas_usuario_referencia` ON `gotas` (`usuario_id`,`referencia`);--> statement-breakpoint
CREATE INDEX `gotas_dia` ON `gotas` (`dia`);--> statement-breakpoint
CREATE TABLE `gratitudes` (
	`id` text PRIMARY KEY NOT NULL,
	`autor_id` text NOT NULL,
	`contenido` text NOT NULL,
	`dia` text NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`autor_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `gratitudes_autor_dia` ON `gratitudes` (`autor_id`,`dia`);--> statement-breakpoint
ALTER TABLE `usuarios` ADD `aparece_en_ranking` integer DEFAULT false NOT NULL;
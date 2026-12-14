CREATE TABLE `cartas_futuro` (
	`id` text PRIMARY KEY NOT NULL,
	`autor_id` text NOT NULL,
	`contenido` text NOT NULL,
	`sensible` integer DEFAULT false NOT NULL,
	`entregar_en` text NOT NULL,
	`entregada` integer DEFAULT false NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`autor_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `cartas_futuro_autor_entrega` ON `cartas_futuro` (`autor_id`,`entregada`,`entregar_en`);--> statement-breakpoint
CREATE TABLE `diario` (
	`id` text PRIMARY KEY NOT NULL,
	`usuario_id` text NOT NULL,
	`dia` text NOT NULL,
	`animo` text NOT NULL,
	`nota` text,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`actualizado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `diario_usuario_dia` ON `diario` (`usuario_id`,`dia`);
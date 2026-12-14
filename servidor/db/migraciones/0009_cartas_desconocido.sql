CREATE TABLE `cartas_desconocido` (
	`id` text PRIMARY KEY NOT NULL,
	`autor_id` text NOT NULL,
	`grupo_autor` text NOT NULL,
	`contenido` text NOT NULL,
	`estado` text DEFAULT 'visible' NOT NULL,
	`destinatario_id` text,
	`entregada_en` text,
	`dia_entrega` text,
	`gesto` integer DEFAULT false NOT NULL,
	`respuesta` text,
	`respuesta_en` text,
	`respuesta_estado` text,
	`dia_escrita` text NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`autor_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`destinatario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `cartas_pendientes` ON `cartas_desconocido` (`destinatario_id`,`estado`,`grupo_autor`);--> statement-breakpoint
CREATE INDEX `cartas_destinatario_dia` ON `cartas_desconocido` (`destinatario_id`,`dia_entrega`);--> statement-breakpoint
CREATE TABLE `reportes_carta` (
	`id` text PRIMARY KEY NOT NULL,
	`carta_id` text NOT NULL,
	`reportante_id` text NOT NULL,
	`objeto` text NOT NULL,
	`motivo` text NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`resuelto` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`carta_id`) REFERENCES `cartas_desconocido`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`reportante_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reportes_carta_uno` ON `reportes_carta` (`carta_id`,`reportante_id`,`objeto`);
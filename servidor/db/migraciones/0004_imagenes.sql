CREATE TABLE `imagenes` (
	`id` text PRIMARY KEY NOT NULL,
	`dueno_id` text NOT NULL,
	`uso` text NOT NULL,
	`objeto_id` text NOT NULL,
	`datos` blob NOT NULL,
	`ancho` integer NOT NULL,
	`alto` integer NOT NULL,
	`estado` text DEFAULT 'visible' NOT NULL,
	`motivo_estado` text,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`dueno_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `imagenes_uso_objeto` ON `imagenes` (`uso`,`objeto_id`);--> statement-breakpoint
CREATE TABLE `reportes_imagen` (
	`id` text PRIMARY KEY NOT NULL,
	`imagen_id` text NOT NULL,
	`reportante_id` text NOT NULL,
	`motivo` text NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`resuelto` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`imagen_id`) REFERENCES `imagenes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`reportante_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reportes_imagen_uno_por_cuenta` ON `reportes_imagen` (`imagen_id`,`reportante_id`);
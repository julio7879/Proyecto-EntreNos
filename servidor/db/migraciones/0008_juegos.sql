CREATE TABLE `partidas` (
	`id` text PRIMARY KEY NOT NULL,
	`usuario_id` text NOT NULL,
	`juego` text NOT NULL,
	`puntaje` integer NOT NULL,
	`semana` text NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `partidas_juego_semana` ON `partidas` (`juego`,`semana`,`puntaje`);--> statement-breakpoint
CREATE TABLE `progreso_juegos` (
	`usuario_id` text NOT NULL,
	`juego` text NOT NULL,
	`estado` text NOT NULL,
	`mejor_marca` integer DEFAULT 0 NOT NULL,
	`actualizado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	PRIMARY KEY(`usuario_id`, `juego`),
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);

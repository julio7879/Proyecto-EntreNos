CREATE TABLE `categorias` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`nombre` text NOT NULL,
	`descripcion` text NOT NULL,
	`sensible` integer NOT NULL,
	`orden` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categorias_slug_unique` ON `categorias` (`slug`);--> statement-breakpoint
CREATE TABLE `eventos` (
	`id` text PRIMARY KEY NOT NULL,
	`titulo` text NOT NULL,
	`descripcion` text NOT NULL,
	`categoria_id` text,
	`inicia_en` text NOT NULL,
	`duracion_min` integer NOT NULL,
	`patrocinador` text NOT NULL,
	`ponente_nombre` text,
	`ponente_psicologo_id` text,
	`propuesto_por` text NOT NULL,
	`estado` text NOT NULL,
	`motivo_estado` text,
	`revisado_por` text,
	`es_ejemplo` integer DEFAULT false NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`categoria_id`) REFERENCES `categorias`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`ponente_psicologo_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `eventos_estado_inicio` ON `eventos` (`estado`,`inicia_en`);--> statement-breakpoint
CREATE TABLE `eventos_auditoria` (
	`id` text PRIMARY KEY NOT NULL,
	`tipo` text NOT NULL,
	`actor` text NOT NULL,
	`objeto_tipo` text,
	`objeto_id` text,
	`motivo` text,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `auditoria_tipo_fecha` ON `eventos_auditoria` (`tipo`,`creado_en`);--> statement-breakpoint
CREATE TABLE `foros` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`categoria_id` text NOT NULL,
	`titulo` text NOT NULL,
	`descripcion` text NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`categoria_id`) REFERENCES `categorias`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `foros_slug_unique` ON `foros` (`slug`);--> statement-breakpoint
CREATE TABLE `inscripciones_evento` (
	`evento_id` text NOT NULL,
	`usuario_id` text NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	PRIMARY KEY(`evento_id`, `usuario_id`),
	FOREIGN KEY (`evento_id`) REFERENCES `eventos`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `moderadores_foro` (
	`foro_id` text NOT NULL,
	`usuario_id` text NOT NULL,
	`asignado_por` text NOT NULL,
	`asignado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	PRIMARY KEY(`foro_id`, `usuario_id`),
	FOREIGN KEY (`foro_id`) REFERENCES `foros`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `perfiles_psicologo` (
	`usuario_id` text PRIMARY KEY NOT NULL,
	`nombre` text NOT NULL,
	`tarjeta_profesional` text NOT NULL,
	`ciudad` text NOT NULL,
	`especialidad` text NOT NULL,
	`contacto` text NOT NULL,
	`estado` text DEFAULT 'PENDIENTE' NOT NULL,
	`motivo_estado` text,
	`revisado_por` text,
	`revisado_en` text,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `perfiles_tarjeta_unica` ON `perfiles_psicologo` (`tarjeta_profesional`);--> statement-breakpoint
CREATE INDEX `perfiles_estado_ciudad` ON `perfiles_psicologo` (`estado`,`ciudad`);--> statement-breakpoint
CREATE TABLE `publicaciones` (
	`id` text PRIMARY KEY NOT NULL,
	`foro_id` text NOT NULL,
	`autor_id` text NOT NULL,
	`padre_id` text,
	`contenido` text NOT NULL,
	`preferencia` text DEFAULT 'todo' NOT NULL,
	`sensible` integer DEFAULT false NOT NULL,
	`reescrita` integer DEFAULT false NOT NULL,
	`fuente_clasificacion` text NOT NULL,
	`estado` text DEFAULT 'visible' NOT NULL,
	`motivo_estado` text,
	`es_ejemplo` integer DEFAULT false NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`foro_id`) REFERENCES `foros`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`autor_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `publicaciones_foro_estado_fecha` ON `publicaciones` (`foro_id`,`estado`,`creado_en`);--> statement-breakpoint
CREATE TABLE `reacciones` (
	`publicacion_id` text NOT NULL,
	`usuario_id` text NOT NULL,
	`tipo` text NOT NULL,
	PRIMARY KEY(`publicacion_id`, `usuario_id`, `tipo`),
	FOREIGN KEY (`publicacion_id`) REFERENCES `publicaciones`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `reportes` (
	`id` text PRIMARY KEY NOT NULL,
	`publicacion_id` text NOT NULL,
	`reportante_id` text NOT NULL,
	`motivo` text NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`resuelto` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`publicacion_id`) REFERENCES `publicaciones`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`reportante_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `reportes_uno_por_cuenta` ON `reportes` (`publicacion_id`,`reportante_id`);--> statement-breakpoint
CREATE TABLE `sesiones` (
	`id` text PRIMARY KEY NOT NULL,
	`hash_token` text NOT NULL,
	`usuario_id` text NOT NULL,
	`recordar` integer NOT NULL,
	`ultima_actividad` text NOT NULL,
	`expira_en` text NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sesiones_hash_token_unico` ON `sesiones` (`hash_token`);--> statement-breakpoint
CREATE TABLE `textos_privados` (
	`id` text PRIMARY KEY NOT NULL,
	`autor_id` text NOT NULL,
	`contenido` text NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`actualizado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`autor_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `usuarios` (
	`id` text PRIMARY KEY NOT NULL,
	`alias` text NOT NULL,
	`alias_clave` text NOT NULL,
	`hash_contrasena` text NOT NULL,
	`hash_frase` text,
	`rol` text NOT NULL,
	`rango_edad` text,
	`acepto_condiciones_en` text,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `usuarios_alias_clave_unico` ON `usuarios` (`alias_clave`);
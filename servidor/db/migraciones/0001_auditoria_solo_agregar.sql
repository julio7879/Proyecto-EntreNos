-- RN-15: los eventos de auditoría son inmutables. Ningún rol puede editarlos ni borrarlos.
CREATE TRIGGER auditoria_sin_update
BEFORE UPDATE ON eventos_auditoria
BEGIN
  SELECT RAISE(ABORT, 'eventos_auditoria es de solo agregar (RN-15)');
END;
--> statement-breakpoint
CREATE TRIGGER auditoria_sin_delete
BEFORE DELETE ON eventos_auditoria
BEGIN
  SELECT RAISE(ABORT, 'eventos_auditoria es de solo agregar (RN-15)');
END;

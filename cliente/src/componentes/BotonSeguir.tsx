// Seguir a un psicólogo verificado (D-68). Solo se muestra el total de seguidores (D-69).
import { useState } from "react";
import { Link } from "react-router";
import type { EstadoSeguimiento } from "../../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "../api.ts";
import { Icono } from "./Iconos.tsx";

type Props = { alias: string; nombre: string; siguiendo: boolean; seguidores: number; puedoSeguir: boolean; conSesion: boolean };

export function BotonSeguir({ alias, nombre, siguiendo: inicial, seguidores: total, puedoSeguir, conSesion }: Props) {
  const [estado, setEstado] = useState<EstadoSeguimiento>({ siguiendo: inicial, seguidores: total });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  async function alternar() {
    setEnviando(true);
    setError("");
    try {
      setEstado(await api<EstadoSeguimiento>(`/psicologos/${encodeURIComponent(alias)}/seguir`, { metodo: estado.siguiendo ? "DELETE" : "PUT" }));
    } catch (e) {
      setError(e instanceof FalloApi ? e.message : "No pudimos guardar esto ahora.");
    } finally {
      setEnviando(false);
    }
  }

  const texto = `${estado.seguidores} ${estado.seguidores === 1 ? "seguidor" : "seguidores"}`;
  return (
    <div className="seguir">
      {puedoSeguir && (
        <button
          type="button"
          className="boton boton--secundario boton--compacto boton-seguir"
          aria-pressed={estado.siguiendo}
          aria-label={estado.siguiendo ? `Siguiendo a ${nombre}. Dejar de seguir` : `Seguir a ${nombre}`}
          disabled={enviando}
          onClick={alternar}
        >
          <Icono nombre={estado.siguiendo ? "check" : "seguir"} tamano={18} />
          {estado.siguiendo ? "Siguiendo" : "Seguir"}
        </button>
      )}
      <span className="seguir__total">{texto}</span>
      {!conSesion && (
        <span className="seguir__total">
          · <Link to="/entrar">Entra</Link> para seguirle y recibir avisos de sus charlas
        </span>
      )}
      {error && (
        <span className="mensaje-campo" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

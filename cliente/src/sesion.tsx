import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Yo } from "../../servidor/compartido/esquemas.ts";
import { api, FalloApi } from "./api.ts";

type EstadoSesion = {
  yo: Yo | null;
  cargando: boolean;
  recargar: () => Promise<void>;
  salir: () => Promise<void>;
};

const ContextoSesion = createContext<EstadoSesion | null>(null);

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [yo, setYo] = useState<Yo | null>(null);
  const [cargando, setCargando] = useState(true);

  const recargar = useCallback(async () => {
    try {
      setYo(await api<Yo>("/yo"));
    } catch (e) {
      if (e instanceof FalloApi && e.estado === 401) setYo(null);
    } finally {
      setCargando(false);
    }
  }, []);

  const salir = useCallback(async () => {
    await api("/sesion", { metodo: "DELETE" }).catch(() => undefined);
    setYo(null);
  }, []);

  useEffect(() => {
    void recargar();
  }, [recargar]);

  return <ContextoSesion.Provider value={{ yo, cargando, recargar, salir }}>{children}</ContextoSesion.Provider>;
}

export function useSesion() {
  const ctx = useContext(ContextoSesion);
  if (!ctx) throw new Error("useSesion fuera de ProveedorSesion");
  return ctx;
}

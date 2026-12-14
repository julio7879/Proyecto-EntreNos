import { useEffect, useState } from "react";

/** RNF-10: respeta «reducir movimiento» del sistema. */
export function usarMenosMovimiento() {
  const consulta = typeof window !== "undefined" ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const [reducir, setReducir] = useState(consulta?.matches ?? false);
  useEffect(() => {
    if (!consulta) return;
    const cambiar = () => setReducir(consulta.matches);
    consulta.addEventListener("change", cambiar);
    return () => consulta.removeEventListener("change", cambiar);
  }, []);
  return reducir;
}

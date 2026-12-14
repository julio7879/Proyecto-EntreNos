// Avatar tipográfico determinista por alias o nombre: aporta calidez visual y escaneo rápido
// sin usar fotos personales, cuidando el anonimato real (RN-01, RN-02). Solo los psicólogos
// verificados pueden tener foto (D-74); sin ella se muestran las iniciales.
type TamanoAvatar = "xs" | "sm" | "md" | "lg" | "xl";

type Props = {
  nombre: string;
  tamano?: TamanoAvatar;
  verificado?: boolean;
  enLinea?: boolean;
  esPropio?: boolean;
  /** D-74: foto de un psicólogo verificado. */
  fotoUrl?: string | null;
};

// Pares de superficie suave y texto profundo con contraste alto (WCAG AA+).
const PALETAS = [
  { bg: "#e3e7fb", fg: "#3b3f99", borde: "#b9c1f2" },
  { bg: "#e5edf8", fg: "#1d3557", borde: "#b7cce8" },
  { bg: "#f4e8ed", fg: "#7a2c43", borde: "#dfb8c6" },
  { bg: "#f6ece4", fg: "#784c35", borde: "#e1c4b0" },
  { bg: "#e6f2eb", fg: "#245c47", borde: "#b1d6c1" },
  { bg: "#e9eff6", fg: "#3d5478", borde: "#c1cfe2" },
  { bg: "#efe8fa", fg: "#5a3f8a", borde: "#cdbbe8" },
  { bg: "#f1efe5", fg: "#5f5222", borde: "#d9d1b2" },
] as const;

function hashTexto(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function inicialesDe(nombre: string): string {
  const limpio = nombre.replace(/\(.*?\)/g, "").trim();
  if (!limpio) return "EN";
  // Si tiene espacios (p. ej. "Marta Ruiz"), tomamos primera letra de las dos primeras palabras.
  const palabras = limpio.split(/\s+/).filter(Boolean);
  if (palabras.length >= 2) {
    return `${palabras[0]![0]}${palabras[1]![0]}`.toUpperCase();
  }
  // Si es CamelCase (p. ej. "NubeQuieta27"), tomamos dos mayúsculas.
  const mayus = limpio.match(/[A-ZÁÉÍÓÚÑ]/g);
  if (mayus && mayus.length >= 2) {
    return `${mayus[0]}${mayus[1]}`.toUpperCase();
  }
  return limpio.slice(0, 2).toUpperCase();
}

export function AvatarAlias({ nombre, tamano = "sm", verificado = false, enLinea = false, esPropio = false, fotoUrl = null }: Props) {
  const paleta = verificado
    ? { bg: "#e3e7fb", fg: "#3b3f99", borde: "#6f7bd6" }
    : esPropio
      ? { bg: "#23265e", fg: "#ffffff", borde: "#3b3f99" }
      : PALETAS[hashTexto(nombre) % PALETAS.length]!;

  return (
    <span
      className={`avatar-alias avatar-alias--${tamano} ${verificado ? "avatar-alias--verificado" : ""}`}
      style={{ backgroundColor: paleta.bg, color: paleta.fg, borderColor: paleta.borde }}
      aria-hidden="true"
    >
      {fotoUrl ? <img className="avatar-alias__foto" src={fotoUrl} alt="" /> : <span className="avatar-alias__iniciales">{inicialesDe(nombre)}</span>}
      {verificado && (
        <span className="avatar-alias__sello" title="Psicólogo/a verificado/a">
          <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="m3.5 8.5 3 3 6-6.5" />
          </svg>
        </span>
      )}
      {!verificado && enLinea && <span className="avatar-alias__punto" />}
    </span>
  );
}

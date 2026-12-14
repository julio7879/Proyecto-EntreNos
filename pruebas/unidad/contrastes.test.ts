// RNF-09 (WCAG 2.1 AA) y D-57 a D-60: contraste calculado de las combinaciones aprobadas del sistema visual.
// Lee los colores directamente de cliente/src/estilos/tokens.css, así que un cambio de token que rompa un contraste falla aquí.
import { readFileSync } from "node:fs";
import path from "node:path";

const css = readFileSync(path.resolve("cliente/src/estilos/tokens.css"), "utf8");
const tokens = new Map([...css.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6})\b/g)].map((m) => [m[1]!, m[2]!.toLowerCase()]));

function color(nombre: string): string {
  if (nombre.startsWith("#")) return nombre.toLowerCase();
  const valor = tokens.get(nombre);
  if (!valor) throw new Error(`Token sin valor hexadecimal: ${nombre}`);
  return valor;
}

function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(color(a)), luminancia(color(b))];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const TEXTO = 4.5; // texto normal
const NO_TEXTO = 3; // bordes de campos, anillos de foco e indicadores (WCAG 1.4.11)

// [primer plano, fondo, mínimo, uso]
const COMBINACIONES: [string, string, number, string][] = [
  ["--en-text", "--en-bg", TEXTO, "texto principal sobre el fondo"],
  ["--en-text", "--en-surface", TEXTO, "texto principal en tarjetas"],
  ["--en-text", "--en-surface-alt", TEXTO, "texto en navegación seleccionada"],
  ["--en-text-secondary", "--en-bg", TEXTO, "metadatos sobre el fondo"],
  ["--en-text-secondary", "--en-surface", TEXTO, "metadatos en tarjetas"],
  ["--en-text-secondary", "--en-surface-alt", TEXTO, "metadatos en superficie secundaria"],
  ["--en-brand-900", "--en-bg", TEXTO, "títulos sobre el fondo"],
  ["--en-brand-900", "--en-surface", TEXTO, "títulos en tarjetas"],
  ["--en-brand-800", "--en-bg", TEXTO, "enlaces sobre el fondo"],
  ["--en-brand-800", "--en-surface", TEXTO, "enlaces en tarjetas"],
  ["--en-brand-800", "--en-surface-alt", TEXTO, "enlace activo en la barra lateral"],
  ["#ffffff", "--en-brand-800", TEXTO, "botón principal"],
  ["#ffffff", "--en-brand-700", TEXTO, "botón principal al pasar el cursor"],
  ["--en-bg", "--en-brand-800", TEXTO, "texto claro sobre paneles de marca"],
  ["--en-brand-900", "--en-accent", TEXTO, "texto sobre el acento"],
  ["--en-brand-900", "--en-accent-hover", TEXTO, "botón cálido «Nueva historia» al pasar el cursor"],
  ["--en-text", "--en-accent-soft", TEXTO, "texto sobre selección suave"],
  // Estados (D-60)
  ["--en-success", "--en-success-bg", TEXTO, "éxito"],
  ["--en-warning", "--en-warning-bg", TEXTO, "advertencia (filtro y fallos)"],
  ["--en-danger", "--en-danger-bg", TEXTO, "mensaje de campo"],
  ["#ffffff", "--en-danger", TEXTO, "botón «Eliminar mi cuenta»"],
  ["#ffffff", "--en-danger-hover", TEXTO, "botón «Eliminar mi cuenta» al pasar el cursor"],
  ["--en-info", "--en-info-bg", TEXTO, "información"],
  ["--en-cuidado", "--en-cuidado-bg", TEXTO, "etiqueta de aviso de cuidado"],
  // Ayuda (D-58)
  ["#ffffff", "--en-ayuda", TEXTO, "botón y panel de ayuda"],
  ["#ffffff", "--en-ayuda-hover", TEXTO, "botón de ayuda al pasar el cursor"],
  ["--en-ayuda", "--en-ayuda-bg", TEXTO, "tarjetas de líneas de ayuda"],
  ["--en-ayuda", "#ffffff", TEXTO, "botón claro dentro del panel de ayuda"],
  // Categorías: la variante de texto sobre su fondo suave, sobre blanco y sobre el fondo general
  ...(["prevencion", "depresion", "adicciones", "historias", "motivacion"] as const).flatMap((c): [string, string, number, string][] => [
    [`--cat-${c}-texto`, `--cat-${c}-bg`, TEXTO, `texto de la categoría ${c} sobre su fondo`],
    [`--cat-${c}-texto`, "--en-surface", TEXTO, `texto de la categoría ${c} en tarjetas`],
    [`--cat-${c}-texto`, "--en-bg", TEXTO, `texto de la categoría ${c} sobre el fondo`],
    [`--cat-${c}`, "--en-surface", NO_TEXTO, `borde de la categoría ${c}`],
  ]),
  // Componentes no textuales
  ["--en-control-border", "--en-surface", NO_TEXTO, "borde de campos"],
  ["--en-control-border", "--en-bg", NO_TEXTO, "borde de campos sobre el fondo"],
  ["--en-focus", "--en-surface", NO_TEXTO, "foco en tarjetas"],
  ["--en-focus", "--en-bg", NO_TEXTO, "foco sobre el fondo"],
  ["--en-focus", "--en-surface-alt", NO_TEXTO, "foco en superficie secundaria"],
  ["--en-accent", "--en-brand-800", NO_TEXTO, "foco sobre paneles de marca"],
  ["--en-accent", "--en-brand-900", NO_TEXTO, "foco sobre la marca profunda"],
  ["--en-accent", "--en-ayuda", NO_TEXTO, "foco dentro del panel de ayuda"],
];

describe("Contrastes del sistema visual (RNF-09)", () => {
  it.each(COMBINACIONES)("%s sobre %s ≥ %s:1 (%s)", (primero, fondo, minimo) => {
    expect(contraste(primero, fondo)).toBeGreaterThanOrEqual(minimo);
  });

  it("el acento durazno nunca lleva texto blanco (DS §3.1, D-73)", () => {
    expect(contraste("#ffffff", "--en-accent")).toBeLessThan(TEXTO);
  });

  it("los valores de D-73 coinciden con el cálculo", () => {
    expect(contraste("--en-text", "--en-bg")).toBeCloseTo(14.58, 1);
    expect(contraste("#ffffff", "--en-brand-800")).toBeCloseTo(8.91, 1);
    expect(contraste("--en-brand-900", "--en-accent")).toBeCloseTo(9.32, 1);
  });
});

// RNF-11: ningún texto que ve la persona usa palabras de reproche.
// Se revisan los literales con espacios (frases) y el texto entre etiquetas JSX, sin comentarios.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const PROHIBIDAS = /\b(error(es)?|inv[aá]lid[oa]s?|prohibid[oa]s?|denegad[oa]s?|violaci[oó]n(es)?)\b/i;

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const ruta = path.join(dir, f);
    if (statSync(ruta).isDirectory()) return ruta.includes(`${path.sep}filtro`) ? [] : archivos(ruta);
    return /\.(tsx?|json)$/.test(f) ? [ruta] : [];
  });
}

function textosVisibles(codigo: string): string[] {
  const sinComentarios = codigo.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
  const literales = [...sinComentarios.matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*?)\1/g)].map((m) => m[2]!).filter((t) => /\s/.test(t));
  const jsx = [...sinComentarios.matchAll(/>([^<>{}]*[A-Za-zÁÉÍÓÚáéíóúñ][^<>{}]*)</g)].map((m) => m[1]!.trim());
  return [...literales, ...jsx];
}

describe("Tono de los textos (RNF-11)", () => {
  const rutas = [...archivos(path.resolve("cliente/src")), ...archivos(path.resolve("servidor"))].filter(
    (r) => !r.endsWith(".json") || r.includes("config"),
  );
  it.each(rutas.map((r) => [path.relative(process.cwd(), r)]))("%s no usa palabras de reproche", (ruta) => {
    const malos = textosVisibles(readFileSync(ruta, "utf8")).filter((t) => PROHIBIDAS.test(t));
    expect(malos).toEqual([]);
  });

  it("los parámetros y ejemplos de config/ tampoco", () => {
    for (const f of ["parametros.json", "ejemplos.json", "categorias.json", "foros.json"]) {
      const valores = JSON.stringify(JSON.parse(readFileSync(path.resolve("config", f), "utf8")), (k, v) => (k === "_nota" ? undefined : v));
      expect(PROHIBIDAS.test(valores), f).toBe(false);
    }
  });
});

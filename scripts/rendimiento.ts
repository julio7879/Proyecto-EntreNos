// RNF-14: p95 ≤ 1 s para acciones sin filtro con 20 usuarios simultáneos.
// Levanta la app en memoria con el contenido de ejemplo, crea 20 sesiones y lanza lecturas concurrentes.
import type { AddressInfo } from "node:net";
import { crearApp } from "../servidor/app.ts";
import { cargarParametros } from "../servidor/config.ts";
import { abrirBd } from "../servidor/db/conexion.ts";
import { sembrarEjemplos } from "../servidor/db/ejemplos.ts";
import { sembrar } from "../servidor/db/sembrar.ts";
import { Filtro } from "../servidor/modulos/filtro/filtro.ts";

const USUARIOS = 20;
const PETICIONES_POR_USUARIO = 25;

const bd = await abrirBd(":memory:");
process.env.SIN_EJEMPLOS = "1";
await sembrar(bd);
await sembrarEjemplos(bd);
const parametros = cargarParametros();
parametros.limites.registrosPorHoraPorOrigen = 1000; // solo para crear las 20 cuentas de la prueba
const app = crearApp({ bd, parametros, ahora: () => new Date(), produccion: false, filtro: new Filtro(null) });
const servidor = app.listen(0);
const base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`;

async function crearSesion(i: number) {
  const r = await fetch(`${base}/registro`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      alias: `Carga${i}x`,
      contrasena: "clave-de-carga-1",
      rangoEdad: "18_mas",
      aceptaciones: { normas: true, noClinico: true, datosSensibles: true },
    }),
  });
  return r.headers.get("set-cookie")!.split(";")[0]!;
}

const cookies = await Promise.all(Array.from({ length: USUARIOS }, (_, i) => crearSesion(i)));
const rutas = ["/foros/dias-grises", "/novedades", "/categorias", "/eventos", "/psicologos"];
const tiempos: number[] = [];

await Promise.all(
  cookies.map(async (cookie, u) => {
    for (let i = 0; i < PETICIONES_POR_USUARIO; i++) {
      const ruta = rutas[(u + i) % rutas.length]!;
      const inicio = performance.now();
      const r = await fetch(base + ruta, { headers: { cookie } });
      await r.arrayBuffer();
      tiempos.push(performance.now() - inicio);
      if (!r.ok) throw new Error(`${ruta} respondió ${r.status}`);
    }
  }),
);
servidor.close();

const orden = tiempos.sort((a, b) => a - b);
const p = (x: number) => orden[Math.min(orden.length - 1, Math.ceil((x / 100) * orden.length) - 1)]!.toFixed(0);
console.log(`Peticiones: ${orden.length} con ${USUARIOS} usuarios simultáneos`);
console.log(`p50 ${p(50)} ms · p95 ${p(95)} ms · máx ${orden.at(-1)!.toFixed(0)} ms (meta p95 ≤ 1000 ms)`);
process.exit(Number(p(95)) <= 1000 ? 0 : 1);

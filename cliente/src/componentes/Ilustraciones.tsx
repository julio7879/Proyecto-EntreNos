// Ilustraciones decorativas del concepto «Patio» (D-51, D-52). Dibujadas en código, sin archivos de terceros.
// Todas son decorativas: aria-hidden y fuera del orden de tabulación.

type Punto = [number, number];

/** Punto y tangente sobre una curva cuadrática de Bézier. */
function bezier(p0: Punto, p1: Punto, p2: Punto, t: number) {
  const u = 1 - t;
  const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
  const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
  const dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
  const dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
  return { x, y, angulo: Math.atan2(dy, dx) };
}

/** Hoja alargada y puntiaguda que nace en (x, y) y apunta en la dirección «angulo». */
function hoja(x: number, y: number, angulo: number, largo: number, ancho: number) {
  const cos = Math.cos(angulo);
  const sin = Math.sin(angulo);
  const punto = (a: number, b: number): string => `${(x + a * cos - b * sin).toFixed(1)} ${(y + a * sin + b * cos).toFixed(1)}`;
  return `M${punto(0, 0)} Q${punto(largo * 0.45, ancho)} ${punto(largo, 0)} Q${punto(largo * 0.45, -ancho)} ${punto(0, 0)}Z`;
}

/** Fronda de helecho: tallo curvo con foliolos que se acortan hacia la punta. */
function fronda(curvatura = 60, pares = 22): string {
  const base: Punto = [100, 400];
  const control: Punto = [100 + curvatura, 200];
  const punta: Punto = [100 + curvatura * 0.4, 10];
  const partes: string[] = [];
  for (let i = 1; i <= pares; i++) {
    const t = i / (pares + 1);
    const { x, y, angulo } = bezier(base, control, punta, t);
    const largo = 78 * Math.pow(Math.sin(Math.PI * (0.15 + 0.85 * (1 - t))), 0.9) * (1 - t * 0.35) + 8;
    const ancho = largo * 0.2;
    const inclinacion = 1.05; // los foliolos miran hacia la punta
    partes.push(hoja(x, y, angulo + inclinacion, largo, ancho));
    partes.push(hoja(x, y, angulo - inclinacion, largo, ancho));
  }
  return partes.join(" ");
}

const FRONDA_RECTA = fronda(40);
const FRONDA_CURVA = fronda(110);

export function Helecho({ curva = false, className }: { curva?: boolean; className?: string }) {
  return (
    <svg className={className} viewBox="-20 0 280 410" aria-hidden="true" focusable="false">
      <path d={curva ? "M100 400 Q210 200 144 10" : "M100 400 Q140 200 116 10"} fill="none" stroke="currentColor" strokeWidth="3" />
      <path d={curva ? FRONDA_CURVA : FRONDA_RECTA} fill="currentColor" />
    </svg>
  );
}

/** Sombras de hojas sobre el fondo, como sol de tarde filtrándose entre plantas. */
export function SombrasDeHojas() {
  return (
    <div className="sombras-hojas" aria-hidden="true">
      <Helecho className="sombra sombra--1" curva />
      <Helecho className="sombra sombra--2" />
      <Helecho className="sombra sombra--3" curva />
      <Helecho className="sombra sombra--4" />
    </div>
  );
}

/** Arco de patio colonial con helechos y luz de tarde: el fondo de la historia en la portada. */
export function ArcoPatio() {
  return (
    <div className="arco" aria-hidden="true">
      <div className="arco__luz" />
      <Helecho className="arco__helecho arco__helecho--1" curva />
      <Helecho className="arco__helecho arco__helecho--2" />
      <Helecho className="arco__helecho arco__helecho--3" curva />
      <div className="arco__baldosas" />
    </div>
  );
}

// El jardín de EntreNos (D-79, RF-52, RF-53, RN-22): crece con las gotas de cuidado del mes.
// Cada quien ve solo su propio aporte; el ranking es voluntario y no muestra cifras.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ETAPAS_JARDIN, TOPE_GOTAS_DIA, type EstadoJardin, type RankingJardin } from "../../../../servidor/compartido/esquemas.ts";
import { api } from "../../api.ts";

const NOMBRES_MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const COLORES_FLOR = ["#ffc8a8", "#d98ba3", "#f2c14e", "#b9c1f2", "#ffffff"];
/** Plantas visibles y flores abiertas por etapa. */
const PLANTAS = [0, 6, 12, 18, 24, 30];
const FLORES = [0, 0, 5, 12, 20, 30];

function DibujoJardin({ etapa }: { etapa: number }) {
  const plantas = PLANTAS[etapa]!;
  const flores = FLORES[etapa]!;
  const alto = 18 + etapa * 9;
  return (
    <svg className="jardin__dibujo" viewBox="0 0 600 240" aria-hidden="true">
      <defs>
        <linearGradient id="jardin-cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e3e7fb" />
          <stop offset="1" stopColor="#fff4ec" />
        </linearGradient>
      </defs>
      <rect width="600" height="240" fill="url(#jardin-cielo)" />
      <circle cx="520" cy="55" r="28" fill="#f2c14e" opacity={0.5 + etapa * 0.1} />
      <path d="M0 175 Q150 150 300 168 T600 160 V240 H0Z" fill="#9a6b4f" />
      <path d="M0 190 Q160 172 320 186 T600 180 V240 H0Z" fill="#7a523c" />
      {plantas === 0 &&
        [80, 170, 260, 350, 440, 530].map((x, i) => (
          <g key={x}>
            <ellipse cx={x} cy={184 + (i % 2) * 6} rx="14" ry="5" fill="#9a6b4f" />
            <ellipse cx={x} cy={180 + (i % 2) * 6} rx="4" ry="3" fill="#f2c14e" />
          </g>
        ))}
      {Array.from({ length: plantas }, (_, i) => {
        const x = 30 + ((i * 97) % 540);
        const base = 182 + ((i * 7) % 14);
        const h = alto - ((i * 5) % 12);
        const flor = i < flores;
        return (
          <g key={i}>
            <path d={`M${x} ${base} V${base - h}`} stroke="#4f8a6e" strokeWidth="3" strokeLinecap="round" />
            <path d={`M${x} ${base - h * 0.45} q-12 -4 -14 -14 q12 2 14 14Z`} fill="#7fb89a" />
            <path d={`M${x} ${base - h * 0.65} q12 -4 14 -14 q-12 2 -14 14Z`} fill="#7fb89a" />
            {flor ? (
              <g transform={`translate(${x} ${base - h})`}>
                {[0, 72, 144, 216, 288].map((a) => (
                  <ellipse key={a} cx="0" cy="-7" rx="4.5" ry="7" fill={COLORES_FLOR[i % COLORES_FLOR.length]} transform={`rotate(${a})`} />
                ))}
                <circle r="4" fill="#23265e" />
              </g>
            ) : (
              <circle cx={x} cy={base - h} r="4" fill="#7fb89a" />
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function Jardin() {
  const [jardin, setJardin] = useState<EstadoJardin | null>(null);
  const [ranking, setRanking] = useState<RankingJardin | null>(null);

  useEffect(() => {
    api<EstadoJardin>("/jardin").then(setJardin).catch(() => null);
    api<RankingJardin>("/jardin/ranking").then(setRanking).catch(() => null);
  }, []);

  if (!jardin) return <p>Cargando…</p>;
  const mes = NOMBRES_MES[Number(jardin.mes.slice(5, 7)) - 1];

  return (
    <div className="juego jardin pila">
      <DibujoJardin etapa={jardin.etapa} />
      <div className="jardin__resumen">
        <div>
          <span className="kpi-tarjeta__etiqueta">El jardín de {mes}</span>
          <strong className="jardin__etapa">{jardin.nombreEtapa}</strong>
          <p className="ayuda-campo">
            Este mes la comunidad regó {jardin.total} {jardin.total === 1 ? "gota" : "gotas"}.
            {jardin.faltan !== null && ` Faltan ${jardin.faltan} para «${ETAPAS_JARDIN[jardin.etapa + 1]!.nombre}».`}
          </p>
        </div>
        <div>
          <span className="kpi-tarjeta__etiqueta">Tu aporte (solo tú lo ves)</span>
          <strong className="jardin__etapa">
            {jardin.miAporte} {jardin.miAporte === 1 ? "gota" : "gotas"}
          </strong>
          <p className="ayuda-campo">
            Hoy: {jardin.misGotasHoy} de {TOPE_GOTAS_DIA}. Se riega dando gestos de apoyo, haciendo el check-in del inicio y terminando un ejercicio de calma.
          </p>
        </div>
      </div>

      <section className="jardin__rankings" aria-label="Esta semana">
        <div>
          <h2>Jardineros de la semana</h2>
          {ranking && ranking.jardineros.length > 0 ? (
            <ol className="jardin__lista">
              {ranking.jardineros.map((a) => (
                <li key={a}>🌻 {a}</li>
              ))}
            </ol>
          ) : (
            <p className="vacio">Nadie se ha sumado todavía esta semana.</p>
          )}
          <p className="ayuda-campo">
            Solo aparece quien lo activa en <Link to="/cuenta">Mi cuenta</Link>{jardin.apareceEnRanking ? " (tú lo tienes activado)" : ""}. Se reinicia cada lunes.
          </p>
        </div>
        <div>
          <h2>Foros que más cuidaron</h2>
          {ranking && ranking.foros.length > 0 ? (
            <ol className="jardin__lista">
              {ranking.foros.map((f) => (
                <li key={f.slug}>
                  <Link to={`/foro/${f.slug}`}>{f.titulo}</Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="vacio">Todavía no hay gestos de apoyo esta semana.</p>
          )}
          <p className="ayuda-campo">Cuentan los gestos de apoyo dados en cada foro.</p>
        </div>
      </section>
    </div>
  );
}

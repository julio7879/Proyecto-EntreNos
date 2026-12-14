// Identidad visual de EntreNos: dos arcos orgánicos que se abrazan alrededor de un punto de calma (#ffc8a8).
type Props = {
  variante?: "oscuro" | "claro";
  tamano?: "sm" | "md" | "lg";
  conLema?: boolean;
  soloIsotipo?: boolean;
};

const DIMENSIONES = { sm: 34, md: 40, lg: 48 } as const;

export function LogoEntreNos({ variante = "oscuro", tamano = "md", conLema = false, soloIsotipo = false }: Props) {
  const dim = DIMENSIONES[tamano];
  const claro = variante === "claro";

  return (
    <span className={`logo-entrenos logo-entrenos--${tamano} ${claro ? "logo-entrenos--claro" : ""}`}>
      <svg
        className="logo-entrenos__isotipo"
        width={dim}
        height={dim}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <rect
          width="64"
          height="64"
          rx="18"
          fill={claro ? "rgba(255,255,255,0.14)" : "#f0f2fc"}
          stroke={claro ? "rgba(227,231,251,0.34)" : "#dadef0"}
          strokeWidth="1.5"
        />
        {/* Arco superior izquierdo */}
        <path
          d="M13 31.8C13 20.1 22.1 11 33.4 11c5.1 0 9.1 3.5 9.1 7.6 0 2.7-1.6 4.4-3.7 4.1-2.4-.4-4.2-1.5-7.4-1.5-6.6 0-11.5 5.4-11.5 12.6 0 4.8 1.5 8.9 3.6 12.1 1 1.6-.4 3.4-2.1 2.7C16.2 46.2 13 39.6 13 31.8Z"
          fill={claro ? "#ffffff" : "#23265e"}
        />
        {/* Arco inferior derecho */}
        <path
          d="M51 32.2C51 43.9 41.9 53 30.6 53c-5.1 0-9.1-3.5-9.1-7.6 0-2.7 1.6-4.4 3.7-4.1 2.4.4 4.2 1.5 7.4 1.5 6.6 0 11.5-5.4 11.5-12.6 0-4.8-1.5-8.9-3.6-12.1-1-1.6.4-3.4 2.1-2.7C47.8 17.8 51 24.4 51 32.2Z"
          fill={claro ? "#e3e7fb" : "#3b3f99"}
        />
        {/* Brillo interior */}
        <path
          d="M44.6 31.4c0 6.8-5.1 12.1-11.9 12.1-3.1 0-5.4-.9-7.4-1.4-1.3-.3-2.5.4-2.9 1.6 1.8 1.8 4.9 3 8.5 3 8.7 0 15.6-6.9 15.6-15.4 0-4.6-1.7-8.7-4.4-11.8 1.6 3.5 2.5 7.4 2.5 11.9Z"
          fill={claro ? "#b9c1f2" : "#6f7bd6"}
        />
        {/* Punto central de encuentro */}
        <circle cx="32" cy="32" r="5.2" fill="#ffc8a8" />
      </svg>
      {!soloIsotipo && (
        <span className="logo-entrenos__texto">
          <span className="logo-entrenos__nombre">
            Entre<strong>Nos</strong>
          </span>
          {conLema && <span className="logo-entrenos__lema">Comunidad de apoyo emocional</span>}
        </span>
      )}
    </span>
  );
}

// Identidad visual de EntreNos: dos globos de diálogo que se encuentran formando un corazón en el centro.
type Props = {
  variante?: "oscuro" | "claro";
  tamano?: "sm" | "md" | "lg";
  conLema?: boolean;
  soloIsotipo?: boolean;
};

const DIMENSIONES = { sm: 36, md: 42, lg: 52 } as const;

export function LogoEntreNos({ variante = "oscuro", tamano = "md", conLema = false, soloIsotipo = false }: Props) {
  const dim = DIMENSIONES[tamano];
  const claro = variante === "claro";

  return (
    <span className={`logo-entrenos logo-entrenos--${tamano} ${claro ? "logo-entrenos--claro" : ""}`}>
      <img
        className="logo-entrenos__isotipo"
        src="/imagenes/logo-entrenos.webp"
        width={dim}
        height={dim}
        decoding="async"
        alt=""
        aria-hidden="true"
      />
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

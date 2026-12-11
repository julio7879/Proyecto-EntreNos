import { Helecho } from "./Ilustraciones.tsx";

// Panel lateral en helecho (30 %) que responde la duda principal de quien llega: «¿qué sabrán de mí?».
export function PanelConfianza() {
  return (
    <aside className="panel-confianza" aria-labelledby="titulo-confianza">
      <Helecho className="panel-confianza__helecho" curva />
      <h2 id="titulo-confianza">Lo que nunca te pediremos</h2>
      <ul>
        <li>Tu nombre real</li>
        <li>Tu correo o tu teléfono</li>
        <li>Fotos o documentos</li>
      </ul>
      <p>Solo verás un alias, el tuyo y el de los demás.</p>
      <p>
        Si olvidas la contraseña, podrás volver con una frase de 5 palabras que te daremos al crear la cuenta.
      </p>
    </aside>
  );
}

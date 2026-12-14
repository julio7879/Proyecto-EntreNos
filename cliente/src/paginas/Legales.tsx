// Borradores de la Etapa 3 §11. Requieren revisión jurídica antes de testers reales (puerta G3).
export function Condiciones() {
  return (
    <article className="lectura texto-legal">
      <h1>Condiciones de uso</h1>
      <p className="aviso">
        <strong>Borrador.</strong> Este texto está pendiente de revisión jurídica.
      </p>
      <ol>
        <li>EntreNos es un espacio de apoyo mutuo. No es un servicio de salud ni de emergencia.</li>
        <li>Es para personas desde los 14 años.</li>
        <li>Cuidamos cómo nos hablamos: sin ataques, sin publicar datos de otras personas y sin spam.</li>
        <li>Antes de publicar, un servicio de inteligencia artificial revisa cada texto sin saber quién eres, y puede sugerirte otra forma de decirlo.</li>
        <li>La comunidad puede reportar contenido, y las personas moderadoras pueden ocultarlo explicando el motivo.</li>
        <li>Lo que escriben los psicólogos verificados es orientación general, no una consulta clínica.</li>
      </ol>
    </article>
  );
}

export function Datos() {
  return (
    <article className="lectura texto-legal">
      <h1>Tus datos</h1>
      <p className="aviso">
        <strong>Borrador.</strong> Este texto está pendiente de revisión jurídica (Ley 1581 de 2012).
      </p>
      <h2>Qué guardamos</h2>
      <p>Tu alias, tu rango de edad, tu contraseña y tu frase de recuperación (guardadas de forma que nadie puede leerlas), tus textos y tus reacciones.</p>
      <p>
        Si los usas, también guardamos tu diario (el ánimo de cada día y sus notas), tu frasco de gratitud, tus cartas a tu yo del futuro y las gotas con las
        que riegas el jardín. Solo tú puedes verlos. Tu alias aparece en el ranking del jardín únicamente si lo activas en «Mi cuenta». Los psicólogos verificados
        pueden subir una foto de perfil, que guardamos sin datos de ubicación ni del dispositivo.
      </p>
      <h2>Qué no guardamos</h2>
      <p>Tu nombre, correo, teléfono, documento ni tu dirección de red (esta última solo se usa unas horas para evitar abusos, y nunca junto a tus textos).</p>
      <h2>Para qué</h2>
      <p>
        Para que la comunidad funcione y para cuidar a quienes participan. Lo que escribes para otras personas (historias, comentarios y cartas a un
        desconocido) se analiza con un servicio externo de inteligencia artificial, sin datos de tu cuenta. Tu diario, tu frasco de gratitud y tus cartas a tu
        yo del futuro nunca se envían a ese servicio: los revisan solo las reglas de EntreNos. Si tienes entre 14 y 17 años, ninguno de tus textos se envía a un
        servicio externo: todos los revisan solo las reglas de EntreNos.
      </p>
      <h2>Tus derechos</h2>
      <p>Puedes pedir acceso, corrección y supresión de tus datos. Canal de contacto del responsable: pendiente de definir.</p>
    </article>
  );
}

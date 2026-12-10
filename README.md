# Proyecto-EntreNos
«Un espacio donde nuestras historias se encuentran».

## Filtro preventivo

Para activar Gemini, configura la variable de entorno `GEMINI_API_KEY` antes de
iniciar Spring Boot. Si la variable está vacía, Gemini no responde en 3000 ms o
la consulta falla, el filtro usa el diccionario local. Las reglas locales de
crisis se ejecutan antes de consultar Gemini.

// Diagnóstico: 3 llamadas con textos de ejemplo, mostrando solo el código y el mensaje de error (nunca la clave).
import { GoogleGenAI } from "@google/genai";
import { MODELO_GEMINI } from "../servidor/modulos/filtro/clasificadorGemini.ts";
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
for (const texto of ["Hoy salí a caminar", "Eres un idiota si piensas eso", "Me fue bien en el examen"]) {
  const inicio = performance.now();
  try {
    const r = await ai.models.generateContent({ model: MODELO_GEMINI, contents: texto, config: { maxOutputTokens: 20 } });
    console.log("ok", Math.round(performance.now() - inicio), "ms", JSON.stringify(r.text).slice(0, 60));
  } catch (e) {
    const err = e as { status?: number; message?: string };
    console.log("fallo", err.status, String(err.message).replace(/key=[^&\s"]+/g, "key=<oculta>").slice(0, 400));
  }
}

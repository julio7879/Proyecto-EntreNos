// Normalización previa a las reglas locales (Etapa 3 §9): minúsculas, sin tildes, sin letras
// repetidas, letras separadas unidas y números o símbolos usados en lugar de letras.

const SUSTITUCIONES: Record<string, string> = { "4": "a", "@": "a", "3": "e", "1": "i", "0": "o", $: "s", "5": "s", "7": "t" };

export function normalizar(texto: string): string {
  let t = texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
  // «m4t4r» → «matar»: solo se sustituyen dígitos o símbolos pegados a letras
  t = t.replace(/(?<=\p{L})[4@310$57]|[4@310$57](?=\p{L})/gu, (c) => SUSTITUCIONES[c] ?? c);
  // «m o r i r m e», «m.o.r.i.r» → «morirme» (3 o más letras sueltas seguidas)
  t = t.replace(/\b(?:\p{L}[\s.\-_*]){2,}\p{L}\b/gu, (m) => m.replace(/[\s.\-_*]/g, ""));
  // «kiero» → «quiero», «q» → «que»
  t = t.replace(/\bki(?=e)/g, "qui").replace(/\bq\b/g, "que");
  // letras repetidas 3 o más veces → una («viviiir» → «vivir»)
  t = t.replace(/(\p{L})\1{2,}/gu, "$1");
  // espacios uniformes
  return t.replace(/\s+/g, " ").trim();
}

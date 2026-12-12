// Traducción automática del contenido (títulos, descripciones, comentarios).
// Usa la API gratuita de MyMemory (sin clave). Las traducciones se guardan en
// memoria y en localStorage para no repetir peticiones.
//
// Exporta lo que espera components/Traducir.jsx:
//   traduccionGuardada(texto, idioma) -> string | null
//   traducir(texto, idioma)           -> Promise<string>

const API = "https://api.mymemory.translated.net/get";
const MAX_CHUNK = 400; // la API acepta ~500 bytes por petición; con tildes conviene dejar margen
const MAX_SIMULTANEAS = 3;
const PREFIJO = "trad:";

const memoria = new Map(); // clave -> texto traducido
const enCurso = new Map(); // clave -> Promise (evita pedir dos veces lo mismo)

// ---------- utilidades ----------

function hash(texto) {
  let h = 5381;
  for (let i = 0; i < texto.length; i++) h = ((h << 5) + h + texto.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

const clave = (texto, idioma) => `${PREFIJO}${idioma}:${hash(texto)}:${texto.length}`;

// El contenido de la plataforma está en español; si el idioma destino es "es",
// asumimos que el texto a traducir viene en inglés.
const idiomaOrigen = (destino) => (destino === "es" ? "en" : "es");

function decodificarHtml(texto) {
  const el = document.createElement("textarea");
  el.innerHTML = texto;
  return el.value;
}

// Parte el texto en trozos <= MAX_CHUNK respetando frases y espacios
function partir(texto) {
  const trozos = [];
  const frases = texto.match(/[^.!?\n]+[.!?]*\s*|\n+/g) || [texto];
  let actual = "";

  const empujar = (s) => {
    if (s) trozos.push(s);
  };

  for (const frase of frases) {
    if (frase.length > MAX_CHUNK) {
      empujar(actual);
      actual = "";
      for (let i = 0; i < frase.length; i += MAX_CHUNK) {
        empujar(frase.slice(i, i + MAX_CHUNK));
      }
    } else if ((actual + frase).length > MAX_CHUNK) {
      empujar(actual);
      actual = frase;
    } else {
      actual += frase;
    }
  }
  empujar(actual);
  return trozos;
}

// ---------- cola con límite de peticiones simultáneas ----------

let activas = 0;
const espera = [];

function conCola(tarea) {
  return new Promise((resolve, reject) => {
    const correr = () => {
      activas++;
      tarea()
        .then(resolve, reject)
        .finally(() => {
          activas--;
          if (espera.length) espera.shift()();
        });
    };
    activas < MAX_SIMULTANEAS ? correr() : espera.push(correr);
  });
}

// ---------- llamada a la API ----------

async function traducirTrozo(trozo, destino) {
  // Si el trozo son solo espacios o saltos de línea, no hay nada que traducir
  if (!trozo.trim()) return trozo;

  const url = `${API}?q=${encodeURIComponent(trozo)}&langpair=${idiomaOrigen(destino)}|${destino}`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Traducción: HTTP ${resp.status}`);

  const json = await resp.json();
  const status = Number(json.responseStatus);
  const texto = json.responseData?.translatedText;

  // 429 / aviso de límite diario agotado
  if (status !== 200 || !texto || /MYMEMORY WARNING/i.test(texto)) {
    throw new Error("Traducción no disponible (límite o error de la API)");
  }
  return decodificarHtml(texto);
}

// ---------- API pública ----------

export function traduccionGuardada(texto, idioma) {
  if (!texto || !idioma) return null;
  const k = clave(texto, idioma);

  if (memoria.has(k)) return memoria.get(k);

  try {
    const guardado = localStorage.getItem(k);
    if (guardado !== null) {
      memoria.set(k, guardado);
      return guardado;
    }
  } catch {
    // localStorage no disponible: seguimos solo con la memoria
  }
  return null;
}

export function traducir(texto, idioma) {
  if (!texto?.trim()) return Promise.resolve(texto ?? "");

  const guardada = traduccionGuardada(texto, idioma);
  if (guardada !== null) return Promise.resolve(guardada);

  const k = clave(texto, idioma);
  if (enCurso.has(k)) return enCurso.get(k);

  const promesa = conCola(async () => {
    const trozos = partir(texto);
    const traducidos = [];
    for (const trozo of trozos) {
      traducidos.push(await traducirTrozo(trozo, idioma));
    }
    return traducidos.join("");
  })
    .then((resultado) => {
      memoria.set(k, resultado);
      try {
        localStorage.setItem(k, resultado);
      } catch {
        // si el almacenamiento está lleno, no pasa nada
      }
      return resultado;
    })
    .finally(() => enCurso.delete(k));

  enCurso.set(k, promesa);
  return promesa;
}
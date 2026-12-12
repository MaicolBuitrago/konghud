import { supabase } from "../config/supabase";

const CLAVE = "visitante_id";
let idEnMemoria = null; // por si localStorage no está disponible

function nuevoId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`.padEnd(16, "0");
}

// Identificador anónimo de este navegador (no es una cuenta)
export function idVisitante() {
  try {
    let id = localStorage.getItem(CLAVE);
    if (!id) {
      id = nuevoId();
      localStorage.setItem(CLAVE, id);
    }
    return id;
  } catch {
    idEnMemoria = idEnMemoria || nuevoId();
    return idEnMemoria;
  }
}

// Da o quita el me gusta. data = true si quedó con me gusta
export const alternarMeGusta = (videoId) =>
  supabase.rpc("alternar_me_gusta", {
    p_video_id: videoId,
    p_visitante: idVisitante(),
  });

export const yoDiMeGusta = (videoId) =>
  supabase.rpc("yo_di_me_gusta", {
    p_video_id: videoId,
    p_visitante: idVisitante(),
  });

// Me gusta de un video: data = [{ video_id, total }] (vacío si no tiene)
export const obtenerConteo = (videoId) =>
  supabase.rpc("conteos_me_gusta", { p_video_id: videoId });

// Me gusta de todos los videos (para las tarjetas)
export const listarConteos = () => supabase.rpc("conteos_me_gusta");

// Convierte la respuesta en { [video_id]: total }
export function conteosAMapa(data) {
  const mapa = {};
  (data || []).forEach((c) => (mapa[c.video_id] = Number(c.total)));
  return mapa;
}

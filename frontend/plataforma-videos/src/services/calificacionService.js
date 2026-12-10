import { supabase } from "../config/supabase";

export const obtenerPromedio = (videoId) =>
  supabase
    .from("promedio_calificaciones")
    .select("promedio, total")
    .eq("video_id", videoId)
    .maybeSingle();

// Promedios de todos los videos (para las tarjetas del inicio)
export const listarPromedios = () =>
  supabase.from("promedio_calificaciones").select("video_id, promedio, total");

export const obtenerMiCalificacion = (videoId, usuarioId) =>
  supabase
    .from("calificaciones")
    .select("estrellas")
    .eq("video_id", videoId)
    .eq("usuario_id", usuarioId)
    .maybeSingle();

export const calificar = ({ videoId, usuarioId, estrellas }) =>
  supabase.from("calificaciones").upsert(
    { video_id: videoId, usuario_id: usuarioId, estrellas },
    { onConflict: "video_id,usuario_id" }
  );

import { supabase } from "../config/supabase";

export const listarComentarios = (videoId) =>
  supabase
    .from("comentarios")
    .select("*")
    .eq("video_id", videoId)
    .order("fecha", { ascending: false });

export const crearComentario = ({ videoId, usuarioId, contenido }) =>
  supabase
    .from("comentarios")
    .insert({ video_id: videoId, usuario_id: usuarioId, contenido })
    .select()
    .single();

export const eliminarComentario = (id) =>
  supabase.from("comentarios").delete().eq("id", id);

export function suscribirComentarios(videoId, onCambio) {
  const canal = supabase
    .channel(`comentarios-${videoId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "comentarios", filter: `video_id=eq.${videoId}` },
      onCambio
    )
    .subscribe();
  return () => supabase.removeChannel(canal);
}
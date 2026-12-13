import { supabase } from "../config/supabase";
import { conteosAMapa } from "./meGustaService";

// Me gusta y comentarios de todos los videos: { likes: { [videoId]: n }, comentarios: { [videoId]: n } }
export async function cargarEstadisticas() {
  const [likes, coms] = await Promise.all([
    supabase.rpc("conteos_me_gusta"),
    supabase.rpc("conteos_comentarios"),
  ]);

  let comentarios = conteosAMapa(coms.data);

  // Si todavía no se creó la función conteos_comentarios en Supabase, se cuentan aquí
  if (coms.error) {
    const { data } = await supabase.from("comentarios").select("video_id");
    comentarios = {};
    (data || []).forEach((c) => {
      comentarios[c.video_id] = (comentarios[c.video_id] || 0) + 1;
    });
  }

  return { likes: conteosAMapa(likes.data), comentarios };
}

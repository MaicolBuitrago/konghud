import { supabase } from "../config/supabase";

export const listarNotificaciones = () =>
  supabase
    .from("notificaciones")
    .select("*")
    .order("fecha", { ascending: false })
    .limit(20);

export const marcarLeida = (id) =>
  supabase.from("notificaciones").update({ leida: true }).eq("id", id);

export const marcarTodasLeidas = (usuarioId) =>
  supabase
    .from("notificaciones")
    .update({ leida: true })
    .eq("usuario_id", usuarioId)
    .eq("leida", false);

export function suscribirNotificaciones(usuarioId, onNueva) {
  const canal = supabase
    .channel(`notif-${usuarioId}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "notificaciones", filter: `usuario_id=eq.${usuarioId}` },
      (payload) => onNueva(payload.new)
    )
    .subscribe();
  return () => supabase.removeChannel(canal);
}
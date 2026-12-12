import { supabase } from "../config/supabase";

export const registrar = (nombre, correo, password) =>
  supabase.auth.signUp({
    email: correo,
    password,
    options: { data: { nombre } },
  });

export const iniciarSesion = (correo, password) =>
  supabase.auth.signInWithPassword({ email: correo, password });

export const iniciarConGoogle = () =>
  supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: window.location.origin },
  });

// Envía el correo con el enlace para restablecer la contraseña
export const enviarRecuperacion = (correo) =>
  supabase.auth.resetPasswordForEmail(correo, {
    redirectTo: `${window.location.origin}/restablecer-password`,
  });

// Se usa con la sesión temporal que crea el enlace del correo
export const actualizarPassword = (password) =>
  supabase.auth.updateUser({ password });

export const cerrarSesion = () => supabase.auth.signOut();

export const obtenerPerfil = async (userId) => {
  const { data, error } = await supabase
    .from("perfiles")
    .select("*")
    .eq("id", userId)
    .single();
  return { data, error };
};
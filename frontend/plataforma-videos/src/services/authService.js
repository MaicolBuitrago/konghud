import { supabase } from "../config/supabase";

export const registrar = (nombre, correo, password) =>
  supabase.auth.signUp({
    email: correo,
    password,
    options: { data: { nombre } },
  });

export const iniciarSesion = (correo, password) =>
  supabase.auth.signInWithPassword({ email: correo, password });

export const cerrarSesion = () => supabase.auth.signOut();

export const obtenerPerfil = async (userId) => {
  const { data, error } = await supabase
    .from("perfiles")
    .select("*")
    .eq("id", userId)
    .single();
  return { data, error };
};
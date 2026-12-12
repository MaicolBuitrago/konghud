import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true, // guarda la sesión en el navegador (localStorage)
      autoRefreshToken: true, // renueva el token solo, sin pedir login otra vez
      detectSessionInUrl: true,
      storage: window.localStorage,
    },
  }
);

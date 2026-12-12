import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../config/supabase";
import { obtenerPerfil } from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [cargando, setCargando] = useState(true);

  // Solo cambia cuando entra o sale un usuario, no cuando se renueva el token
  const userId = sesion?.user?.id ?? null;

  // Recupera la sesión guardada al abrir la página y escucha cambios
  useEffect(() => {
    let vivo = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!vivo) return;
      setSesion(data.session);
      if (!data.session) setCargando(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_evento, nuevaSesion) => {
        setSesion(nuevaSesion);
        if (!nuevaSesion) setCargando(false);
      }
    );

    return () => {
      vivo = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Carga el perfil una sola vez por usuario (no en cada renovación de token)
  useEffect(() => {
    if (!userId) {
      setPerfil(null);
      return;
    }

    let vivo = true;
    setCargando(true);
    obtenerPerfil(userId).then(({ data }) => {
      if (!vivo) return;
      setPerfil(data);
      setCargando(false);
    });

    return () => {
      vivo = false;
    };
  }, [userId]);

  const esAdmin = perfil?.rol === "admin";
  const esCreador = perfil?.rol === "creador";
  const puedePublicar = esAdmin || esCreador;

  return (
    <AuthContext.Provider value={{ sesion, perfil, esAdmin, esCreador, puedePublicar, cargando }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

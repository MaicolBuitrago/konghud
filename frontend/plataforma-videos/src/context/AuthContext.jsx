import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../config/supabase";
import { obtenerPerfil } from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSesion(data.session);
      if (!data.session) setCargando(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_evento, nuevaSesion) => {
        setSesion(nuevaSesion);
        if (!nuevaSesion) {
          setPerfil(null);
          setCargando(false);
        }
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!sesion) return;
    obtenerPerfil(sesion.user.id).then(({ data }) => {
      setPerfil(data);
      setCargando(false);
    });
  }, [sesion]);

  const esAdmin = perfil?.rol === "admin";

  return (
    <AuthContext.Provider value={{ sesion, perfil, esAdmin, cargando }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
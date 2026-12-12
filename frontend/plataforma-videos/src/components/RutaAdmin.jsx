import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useIdioma } from "../context/IdiomaContext";

function RutaAdmin({ children }) {
  const { puedePublicar, cargando } = useAuth();
  const { t } = useIdioma();

  if (cargando) return <p style={{ padding: 30 }}>{t("cargando")}</p>;
  if (!puedePublicar) return <Navigate to="/" replace />;

  return children;
}

export default RutaAdmin;
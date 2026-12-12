import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { actualizarPassword } from "../services/authService";
import { useIdioma } from "../context/IdiomaContext";
import "./Auth.css";

// Se llega aquí desde el enlace del correo: Supabase crea una sesión
// temporal (detectSessionInUrl) y con ella se permite cambiar la contraseña.
function RestablecerPassword() {
  const [password, setPassword] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [error, setError] = useState("");
  const [listo, setListo] = useState(false);
  const [cargando, setCargando] = useState(false);
  const { sesion, cargando: cargandoSesion } = useAuth();
  const navigate = useNavigate();
  const { t } = useIdioma();

  const enviar = async (e) => {
    e.preventDefault();
    setError("");

    if (password !== confirmar) {
      setError(t("passwordsNoCoinciden"));
      return;
    }

    setCargando(true);
    const { error } = await actualizarPassword(password);
    setCargando(false);

    if (error) {
      setError(error.message);
      return;
    }
    setListo(true);
    setTimeout(() => navigate("/"), 1500);
  };

  if (cargandoSesion) {
    return (
      <div className="auth-page">
        <p>{t("cargando")}</p>
      </div>
    );
  }

  if (!sesion) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <p className="auth-error">{t("enlace nvalido")}</p>
          <p className="auth-link">
            <Link to="/olvide-password">{t("otro enlace")}</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={enviar}>
        <h2>{t("Nueva contraseña")}</h2>

        <input
          type="password"
          placeholder={t("nueva contrseña")}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
        />
        <input
          type="password"
          placeholder={t("confirmar contraseña")}
          value={confirmar}
          onChange={(e) => setConfirmar(e.target.value)}
          minLength={6}
          required
        />

        {error && <p className="auth-error">{error}</p>}
        {listo && <p className="auth-ok">{t("contraseña ctualizada")}</p>}

        <button type="submit" disabled={cargando || listo}>
          {cargando ? t("guardando") : t("guardar contraseña")}
        </button>
      </form>
    </div>
  );
}

export default RestablecerPassword;
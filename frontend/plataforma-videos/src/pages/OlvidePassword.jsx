import { useState } from "react";
import { Link } from "react-router-dom";
import { enviarRecuperacion } from "../services/authService";
import { useIdioma } from "../context/IdiomaContext";
import "./Auth.css";

function OlvidePassword() {
  const [correo, setCorreo] = useState("");
  const [error, setError] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const { t } = useIdioma();

  const enviar = async (e) => {
    e.preventDefault();
    setError("");
    setCargando(true);

    const { error } = await enviarRecuperacion(correo);
    setCargando(false);

    if (error) {
      setError(error.message);
      return;
    }
    setEnviado(true);
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={enviar}>
        <h2>{t("Recuperar contraseña")}</h2>
        <p className="auth-link">{t("Te enviaremos un enlace para restablecer tu contraseña")}</p>

        <input
          type="email"
          placeholder={t("correo electronico")}
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          required
        />

        {error && <p className="auth-error">{error}</p>}
        {enviado && <p className="auth-ok">{t("Enlace Enviado")}</p>}

        <button type="submit" disabled={cargando || enviado}>
          {cargando ? t("enviando") : t("enviar enlace")}
        </button>

        <p className="auth-link">
          <Link to="/login">{t("volver a inicio de sesión")}</Link>
        </p>
      </form>
    </div>
  );
}

export default OlvidePassword;
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { iniciarSesion, iniciarConGoogle } from "../services/authService";
import { useIdioma } from "../context/IdiomaContext";
import GoogleIcon from "../components/GoogleIcon";
import "./Auth.css";

function Login() {
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const navigate = useNavigate();
  const { t } = useIdioma();

  const enviar = async (e) => {
    e.preventDefault();
    setError("");
    setCargando(true);

    const { error } = await iniciarSesion(correo, password);
    setCargando(false);

    if (error) {
      setError(t("errorCredenciales"));
      return;
    }
    navigate("/");
  };

  const entrarConGoogle = async () => {
    setError("");
    const { error } = await iniciarConGoogle();
    if (error) setError(t("errorGoogle"));
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={enviar}>
        <h2>{t("Iniciar sesion")}</h2>

        <input
          type="email"
          placeholder={t("correo ")}
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder={t("contraseña")}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <Link to="/olvide-password" className="auth-forgot">
          {t("Olvide mi contraseña")}
        </Link>

        {error && <p className="auth-error">{error}</p>}

        <button type="submit" disabled={cargando}>
          {cargando ? t("entrando") : t("entrar")}
        </button>

        <div className="auth-divider">{t("o")}</div>

        <button type="button" className="auth-google" onClick={entrarConGoogle}>
          <GoogleIcon />
          {t("Google")}
        </button>

        <p className="auth-link">
          {t("No tengo cuenta ")}
          <Link to="/registro">{t("Registrarme")}</Link>
        </p>
      </form>
    </div>
  );
}

export default Login;
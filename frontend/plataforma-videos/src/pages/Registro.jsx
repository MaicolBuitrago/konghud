import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registrar, iniciarConGoogle } from "../services/authService";
import { useIdioma } from "../context/IdiomaContext";
import GoogleIcon from "../components/GoogleIcon";
import "./Auth.css";

function Registro() {
  const [nombre, setNombre] = useState("");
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

    const { error } = await registrar(nombre, correo, password);
    setCargando(false);

    if (error) {
      setError(error.message);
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
        <h2>{t("Crear cuenta")}</h2>

        <input
          type="text"
          placeholder={t("nombre")}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          required
        />
        <input
          type="email"
          placeholder={t("correo")}
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder={t("contraseña(6 caracteres min)")}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={6}
          required
        />

        {error && <p className="auth-error">{error}</p>}

        <button type="submit" disabled={cargando}>
          {cargando ? t("creando") : t("registrarme")}
        </button>

        <div className="auth-divider">{t("o")}</div>

        <button type="button" className="auth-google" onClick={entrarConGoogle}>
          <GoogleIcon />
          {t("Google")}
        </button>

        <p className="auth-link">
          {t("Tengo cuenta ")}
          <Link to="/login">{t("Iniciar sesion")}</Link>
        </p>
      </form>
    </div>
  );
}

export default Registro;
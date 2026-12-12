import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Play,
  Film,
  Search,
  LogIn,
  LogOut,
  LayoutDashboard,
  Settings,
  Sun,
  Moon,
  Globe
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { cerrarSesion } from "../services/authService";
import Notificaciones from "./Notificaciones";
import { useIdioma } from "../context/IdiomaContext";
import "./Navbar.css";
import "./Buscador.css";

function Navbar({ tema, cambiarTema }) {

  const [menuAbierto, setMenuAbierto] = useState(false);
  const { sesion, perfil, puedePublicar } = useAuth();
  const { idioma, setIdioma, t } = useIdioma();
  const navigate = useNavigate();
  const [busqueda, setBusqueda] = useState("");
  const location = useLocation();

  // En /buscar muestra la búsqueda actual; en cualquier otra página limpia el campo
  useEffect(() => {
    const q =
      location.pathname === "/buscar"
        ? new URLSearchParams(location.search).get("q") || ""
        : "";
    setBusqueda(q);
  }, [location]);

  const buscar = (e) => {
    e.preventDefault();
    const q = busqueda.trim();
    if (q) navigate(`/buscar?q=${encodeURIComponent(q)}`);
  };

  const salir = async () => {
    await cerrarSesion();
    navigate("/");
  };

  return (
    <nav className="navbar">

     <Link to="/" className="navbar-logo">
      <img src="/logo_konghud.png" alt="KongHud" />
      <h2>KongHub</h2>
    </Link>

      <form className="navbar-search" onSubmit={buscar}>
        <input
          type="text"
          placeholder={t("nav.buscar")}
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <button type="submit" title={t("nav.buscarTitulo")}>
          <Search size={20} />
        </button>
      </form>

      <div className="navbar-actions">

        <Link to="/shorts" className="login-button" title={t("nav.shorts")}>
          <Film size={18} />
          <span className="btn-texto">{t("nav.shorts")}</span>
        </Link>

        {sesion ? (
          <>
            <span className="user-name">{perfil?.nombre}</span>
            <button className="login-button" onClick={salir}>
              <LogOut size={18} />
              <span className="btn-texto">{t("nav.salir")}</span>
            </button>
            {puedePublicar && (
            <Link to="/admin" className="login-button" title={t("nav.panel")}>
              <LayoutDashboard size={18} />
              <span className="btn-texto">{t("nav.panel")}</span>
            </Link>
          )}
          </>
        ) : (
          <button
            className="login-button"
            onClick={() => navigate("/login")}
          >
            <LogIn size={18} />
            {t("auth.iniciarSesion")}
          </button>
        )}

        <Notificaciones />

        <div className="settings-container">

          <button
            className="settings-button"
            onClick={() => setMenuAbierto(!menuAbierto)}
            title={t("nav.ajustes")}
          >
            <Settings size={21} />
          </button>

          {menuAbierto && (

            <div className="settings-menu">

              <h3>{t("nav.ajustes")}</h3>

              <p>{t("nav.apariencia")}</p>

              <button
                className={`theme-option ${tema === "dark" ? "selected" : ""}`}
                onClick={() => {
                  cambiarTema("dark");
                  setMenuAbierto(false);
                }}
              >
                <Moon size={18} />
                {t("nav.oscuro")}
                {tema === "dark" && <span>✓</span>}
              </button>

              <button
                className={`theme-option ${tema === "light" ? "selected" : ""}`}
                onClick={() => {
                  cambiarTema("light");
                  setMenuAbierto(false);
                }}
              >
                <Sun size={18} />
                {t("nav.claro")}
                {tema === "light" && <span>✓</span>}
              </button>

              <p style={{ marginTop: 14 }}>{t("nav.idioma")}</p>

              <button
                className={`theme-option ${idioma === "es" ? "selected" : ""}`}
                onClick={() => {
                  setIdioma("es");
                  setMenuAbierto(false);
                }}
              >
                <Globe size={18} />
                Español
                {idioma === "es" && <span>✓</span>}
              </button>

              <button
                className={`theme-option ${idioma === "en" ? "selected" : ""}`}
                onClick={() => {
                  setIdioma("en");
                  setMenuAbierto(false);
                }}
              >
                <Globe size={18} />
                English
                {idioma === "en" && <span>✓</span>}
              </button>

            </div>

          )}

        </div>

      </div>

    </nav>
  );
}

export default Navbar;
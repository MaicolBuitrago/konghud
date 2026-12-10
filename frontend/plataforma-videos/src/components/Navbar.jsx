import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Play,
  Search,
  LogIn,
  LogOut,
  Settings,
  Sun,
  Moon
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { cerrarSesion } from "../services/authService";
import Notificaciones from "./Notificaciones";
import "./Navbar.css";
import "./Buscador.css";

function Navbar({ tema, cambiarTema }) {

  const [menuAbierto, setMenuAbierto] = useState(false);
  const { sesion, perfil, esAdmin } = useAuth();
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
          placeholder="Buscar videos, capturas, logros..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <button type="submit" title="Buscar">
          <Search size={20} />
        </button>
      </form>

      <div className="navbar-actions">

        {sesion ? (
          <>
            <span className="user-name">{perfil?.nombre}</span>
            <button className="login-button" onClick={salir}>
              <LogOut size={18} />
              Salir
            </button>
            {esAdmin && (
            <Link to="/admin" className="login-button">
              Panel
            </Link>
          )}
          </>
        ) : (
          <button
            className="login-button"
            onClick={() => navigate("/login")}
          >
            <LogIn size={18} />
            Iniciar sesión
          </button>
        )}

        <Notificaciones />

        <div className="settings-container">

          <button
            className="settings-button"
            onClick={() => setMenuAbierto(!menuAbierto)}
            title="Ajustes"
          >
            <Settings size={21} />
          </button>

          {menuAbierto && (

            <div className="settings-menu">

              <h3>Ajustes</h3>

              <p>Apariencia</p>

              <button
                className={`theme-option ${tema === "dark" ? "selected" : ""}`}
                onClick={() => {
                  cambiarTema("dark");
                  setMenuAbierto(false);
                }}
              >
                <Moon size={18} />
                Modo oscuro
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
                Modo claro
                {tema === "light" && <span>✓</span>}
              </button>

            </div>

          )}

        </div>

      </div>

    </nav>
  );
}

export default Navbar;
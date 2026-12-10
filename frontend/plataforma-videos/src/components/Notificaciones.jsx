import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  listarNotificaciones,
  marcarLeida,
  marcarTodasLeidas,
  suscribirNotificaciones,
} from "../services/notificacionService";
import "./Notificaciones.css";

function Notificaciones() {
  const { sesion } = useAuth();
  const navigate = useNavigate();
  const [lista, setLista] = useState([]);
  const [abierto, setAbierto] = useState(false);

  const userId = sesion?.user.id;

  useEffect(() => {
    if (!userId) return;
    listarNotificaciones().then(({ data }) => setLista(data || []));
    return suscribirNotificaciones(userId, (nueva) =>
      setLista((prev) => [nueva, ...prev])
    );
  }, [userId]);

  if (!userId) return null;

  const noLeidas = lista.filter((n) => !n.leida).length;

  const abrir = async (n) => {
    if (!n.leida) {
      await marcarLeida(n.id);
      setLista((prev) => prev.map((x) => (x.id === n.id ? { ...x, leida: true } : x)));
    }
    setAbierto(false);
    if (n.video_id) navigate(`/video/${n.video_id}`);
  };

  const leerTodas = async () => {
    await marcarTodasLeidas(userId);
    setLista((prev) => prev.map((x) => ({ ...x, leida: true })));
  };

  return (
    <div className="notif-container">
      <button className="settings-button" onClick={() => setAbierto(!abierto)} title="Notificaciones">
        <Bell size={21} />
        {noLeidas > 0 && <span className="notif-badge">{noLeidas}</span>}
      </button>

      {abierto && (
        <div className="notif-menu">
          <div className="notif-cabecera">
            <h3>Notificaciones</h3>
            {noLeidas > 0 && <button onClick={leerTodas}>Marcar todas</button>}
          </div>

          {lista.length === 0 && <p className="notif-vacio">No tienes notificaciones.</p>}

          {lista.map((n) => (
            <button
              key={n.id}
              className={n.leida ? "notif-item" : "notif-item nueva"}
              onClick={() => abrir(n)}
            >
              <span>{n.mensaje}</span>
              <small>{new Date(n.fecha).toLocaleString()}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default Notificaciones;

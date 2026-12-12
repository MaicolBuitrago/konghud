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
import { useIdioma } from "../context/IdiomaContext";
import "./Notificaciones.css";

function Notificaciones() {
  const { sesion } = useAuth();
  const navigate = useNavigate();
  const { t, locale } = useIdioma();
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

  // El texto se guarda en español; si tiene el formato de comentario, se muestra en el idioma actual
  const textoNotif = (n) => {
    const m = n.mensaje.match(/^(.*) comentó en "(.*)"$/s);
    return m ? t("notif.comento", { autor: m[1], titulo: m[2] }) : n.mensaje;
  };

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
      <button className="settings-button" onClick={() => setAbierto(!abierto)} title={t("notif.titulo")}>
        <Bell size={21} />
        {noLeidas > 0 && <span className="notif-badge">{noLeidas}</span>}
      </button>

      {abierto && (
        <div className="notif-menu">
          <div className="notif-cabecera">
            <h3>{t("notif.titulo")}</h3>
            {noLeidas > 0 && <button onClick={leerTodas}>{t("notif.marcar")}</button>}
          </div>

          {lista.length === 0 && <p className="notif-vacio">{t("notif.vacio")}</p>}

          {lista.map((n) => (
            <button
              key={n.id}
              className={n.leida ? "notif-item" : "notif-item nueva"}
              onClick={() => abrir(n)}
            >
              <span>{textoNotif(n)}</span>
              <small>{new Date(n.fecha).toLocaleString(locale)}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default Notificaciones;

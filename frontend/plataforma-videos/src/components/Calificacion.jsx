import { useEffect, useState, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import Estrellas from "./Estrellas";
import { useIdioma } from "../context/IdiomaContext";
import {
  obtenerPromedio,
  obtenerMiCalificacion,
  calificar,
} from "../services/calificacionService";

function Calificacion({ videoId }) {
  const { sesion } = useAuth();
  const { t } = useIdioma();
  const [resumen, setResumen] = useState({ promedio: 0, total: 0 });
  const [mia, setMia] = useState(0);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    const { data } = await obtenerPromedio(videoId);
    setResumen(data || { promedio: 0, total: 0 });

    if (sesion) {
      const { data: m } = await obtenerMiCalificacion(videoId, sesion.user.id);
      setMia(m?.estrellas || 0);
    }
  }, [videoId, sesion]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const elegir = async (estrellas) => {
    setError("");
    const { error } = await calificar({
      videoId,
      usuarioId: sesion.user.id,
      estrellas,
    });
    if (error) return setError(error.message);
    cargar();
  };

  return (
    <div className="calificacion">
      <Estrellas valor={mia} onElegir={sesion ? elegir : undefined} />
      <span className="calificacion-info">
        {resumen.total > 0
          ? t("cal.votos", { n: Number(resumen.total), promedio: resumen.promedio })
          : t("cal.sinCalificaciones")}
        {!sesion && t("cal.iniciaParaCalificar")}
      </span>
      {error && <span className="comentarios-error">{error}</span>}
    </div>
  );
}

export default Calificacion;

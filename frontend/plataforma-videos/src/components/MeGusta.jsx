import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { useIdioma } from "../context/IdiomaContext";
import {
  alternarMeGusta,
  yoDiMeGusta,
  obtenerConteo,
} from "../services/meGustaService";

// Botón de me gusta: funciona sin iniciar sesión
function MeGusta({ videoId }) {
  const { t } = useIdioma();
  const [total, setTotal] = useState(0);
  const [leGusta, setLeGusta] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let vivo = true;
    Promise.all([obtenerConteo(videoId), yoDiMeGusta(videoId)]).then(([c, y]) => {
      if (!vivo) return;
      setTotal(Number(c.data?.[0]?.total ?? 0));
      setLeGusta(y.data === true);
    });
    return () => {
      vivo = false;
    };
  }, [videoId]);

  const alternar = async () => {
    if (ocupado) return;
    setOcupado(true);
    setError("");

    // Se actualiza al instante y se revierte si falla
    const antes = { leGusta, total };
    setLeGusta(!leGusta);
    setTotal(Math.max(0, total + (leGusta ? -1 : 1)));

    const { data, error } = await alternarMeGusta(videoId);
    if (error) {
      setLeGusta(antes.leGusta);
      setTotal(antes.total);
      setError(error.message);
    } else {
      setLeGusta(data === true);
      const { data: c } = await obtenerConteo(videoId);
      setTotal(Number(c?.[0]?.total ?? 0));
    }
    setOcupado(false);
  };

  return (
    <div className="megusta">
      <button
        type="button"
        className={leGusta ? "btn-megusta activo" : "btn-megusta"}
        onClick={alternar}
        disabled={ocupado}
        aria-pressed={leGusta}
      >
        <Heart size={20} fill={leGusta ? "currentColor" : "none"} />
        {t("like.meGusta")}
      </button>
      <span className="megusta-info">{t("like.cantidad", { n: total })}</span>
      {error && <span className="comentarios-error">{error}</span>}
    </div>
  );
}

export default MeGusta;

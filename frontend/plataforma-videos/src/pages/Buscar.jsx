import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { buscarVideos } from "../services/videoService";
import { listarConteos, conteosAMapa } from "../services/meGustaService";
import { SECCIONES } from "../config/secciones";
import VideoCard from "../components/VideoCard";
import { useIdioma } from "../context/IdiomaContext";
import "../components/VideoList.css";
import "../components/VideoStats.css";
import "../components/Secciones.css";
import "../components/Buscador.css";

function Buscar() {
  const { t } = useIdioma();
  const [params] = useSearchParams();
  const q = (params.get("q") || "").trim();
  const seccion = params.get("seccion") || "";

  const [resultados, setResultados] = useState([]);
  const [likes, setLikes] = useState({});
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!q) return setResultados([]);

    setCargando(true);
    setError("");
    Promise.all([buscarVideos({ q, seccion }), listarConteos()]).then(
      ([res, conteos]) => {
        if (res.error) setError(res.error.message);
        setResultados(res.data || []);
        setLikes(conteosAMapa(conteos.data));
        setCargando(false);
      }
    );
  }, [q, seccion]);

  const enlace = (clave) => {
    const p = new URLSearchParams({ q });
    if (clave) p.set("seccion", clave);
    return `/buscar?${p.toString()}`;
  };

  return (
    <section className="video-container">
      <h2 className="busqueda-titulo">{q ? t("buscar.resultadosPara", { q }) : t("buscar.titulo")}</h2>

      {!q && <p className="video-vacio">{t("buscar.escribe")}</p>}

      {q && (
        <>
          <div className="categorias-chips">
            <Link to="/" className="chip">
              {t("buscar.todo")}
            </Link>
            {SECCIONES.map((s) => (
              <Link
                key={s.clave}
                to={enlace(seccion === s.clave ? "" : s.clave)}
                className={seccion === s.clave ? "chip activo" : "chip"}
              >
                {t(`seccion.${s.clave}`)}
              </Link>
            ))}
          </div>

          {cargando && <p className="video-vacio">{t("buscar.buscando")}</p>}
          {error && <p className="video-vacio">{error}</p>}

          {!cargando && !error && (
            <p className="busqueda-info">
              {t("buscar.resultados", { n: resultados.length })}
            </p>
          )}

          {!cargando && !error && resultados.length === 0 && (
            <p className="video-vacio">
              {t("buscar.nada")}
            </p>
          )}

          <div className="video-grid">
            {resultados.map((v) => (
              <VideoCard key={v.id} video={v} likes={likes[v.id] ?? 0} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default Buscar;

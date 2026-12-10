import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { buscarVideos } from "../services/videoService";
import { listarPromedios } from "../services/calificacionService";
import { SECCIONES } from "../config/secciones";
import VideoCard from "../components/VideoCard";
import "../components/VideoList.css";
import "../components/VideoStats.css";
import "../components/Secciones.css";
import "../components/Buscador.css";

function Buscar() {
  const [params] = useSearchParams();
  const q = (params.get("q") || "").trim();
  const seccion = params.get("seccion") || "";

  const [resultados, setResultados] = useState([]);
  const [promedios, setPromedios] = useState({});
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!q) return setResultados([]);

    setCargando(true);
    setError("");
    Promise.all([buscarVideos({ q, seccion }), listarPromedios()]).then(
      ([res, proms]) => {
        if (res.error) setError(res.error.message);
        setResultados(res.data || []);
        const mapa = {};
        (proms.data || []).forEach((p) => (mapa[p.video_id] = p));
        setPromedios(mapa);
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
      <h2 className="busqueda-titulo">{q ? `Resultados para "${q}"` : "Buscar"}</h2>

      {!q && <p className="video-vacio">Escribe algo en el buscador de arriba.</p>}

      {q && (
        <>
          <div className="categorias-chips">
            <Link to="/" className="chip">
              Todo
            </Link>
            {SECCIONES.map((s) => (
              <Link
                key={s.clave}
                to={enlace(seccion === s.clave ? "" : s.clave)}
                className={seccion === s.clave ? "chip activo" : "chip"}
              >
                {s.nombre}
              </Link>
            ))}
          </div>

          {cargando && <p className="video-vacio">Buscando...</p>}
          {error && <p className="video-vacio">{error}</p>}

          {!cargando && !error && (
            <p className="busqueda-info">
              {resultados.length} {resultados.length === 1 ? "resultado" : "resultados"}
            </p>
          )}

          {!cargando && !error && resultados.length === 0 && (
            <p className="video-vacio">
              No encontramos nada. Prueba con otras palabras o con una palabra clave distinta.
            </p>
          )}

          <div className="video-grid">
            {resultados.map((v) => (
              <VideoCard key={v.id} video={v} rating={promedios[v.id]} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default Buscar;
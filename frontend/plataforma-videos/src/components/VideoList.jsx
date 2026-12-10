import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Star, Eye } from "lucide-react";
import { listarVideos, listarCategorias } from "../services/videoService";
import { listarPromedios } from "../services/calificacionService";
import "./VideoList.css";
import "./VideoStats.css";
import "./Secciones.css";

export const SECCIONES = [
  { clave: "videos", nombre: "Videos" },
  { clave: "capturas", nombre: "Capturas" },
  { clave: "logros", nombre: "Logros del clan" },
];

const formatearVisitas = (n = 0) =>
  n >= 1000 ? `${(n / 1000).toFixed(1).replace(".0", "")} mil` : String(n);

function VideoList() {
  const [params] = useSearchParams();
  const seccion = params.get("seccion") || "videos";
  const categoria = params.get("categoria") || "";

  const [videos, setVideos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [promedios, setPromedios] = useState({});
  const [cargando, setCargando] = useState(true);

  // Solo las categorías de la sección actual
  useEffect(() => {
    listarCategorias(seccion).then(({ data }) => setCategorias(data || []));
  }, [seccion]);

  useEffect(() => {
    setCargando(true);
    Promise.all([listarVideos({ seccion, categoria }), listarPromedios()]).then(
      ([vids, proms]) => {
        setVideos(vids.data || []);
        const mapa = {};
        (proms.data || []).forEach((p) => (mapa[p.video_id] = p));
        setPromedios(mapa);
        setCargando(false);
      }
    );
  }, [seccion, categoria]);

  // Construye el enlace conservando el otro filtro
  const enlace = (nuevaSeccion, nuevaCategoria) => {
    const p = new URLSearchParams();
    if (nuevaSeccion && nuevaSeccion !== "videos") p.set("seccion", nuevaSeccion);
    if (nuevaCategoria) p.set("categoria", nuevaCategoria);
    const qs = p.toString();
    return qs ? `/?${qs}` : "/";
  };

  return (
    <section className="video-container">
      <nav className="secciones-tabs">
        {SECCIONES.map((s) => (
          <Link
            key={s.clave}
            to={enlace(s.clave, "")}
            className={seccion === s.clave ? "seccion-tab activa" : "seccion-tab"}
          >
            {s.nombre}
          </Link>
        ))}
      </nav>

      <div className="categorias-chips">
        <Link to={enlace(seccion, "")} className={!categoria ? "chip activo" : "chip"}>
          Todas
        </Link>
        {categorias.map((c) => (
          <Link
            key={c.id}
            to={enlace(seccion, c.slug)}
            className={categoria === c.slug ? "chip activo" : "chip"}
          >
            {c.nombre}
          </Link>
        ))}
      </div>

      {cargando && <p className="video-vacio">Cargando...</p>}

      {!cargando && videos.length === 0 && (
        <p className="video-vacio">Todavía no hay nada publicado aquí.</p>
      )}

      <div className="video-grid">
        {videos.map((v) => {
          const rating = promedios[v.id];
          return (
            <Link key={v.id} to={`/video/${v.id}`} className="video-card">
              <div className="video-thumbnail">
                {v.tipo === "imagen" ? (
                  <img src={v.url_video} alt={v.titulo} loading="lazy" />
                ) : (
                  <>
                    <video src={`${v.url_video}#t=0.5`} preload="metadata" muted />
                    <span>▶</span>
                  </>
                )}
              </div>
              <h3>{v.titulo}</h3>
              <p>{v.descripcion}</p>
              {v.categorias && <span className="video-etiqueta">{v.categorias.nombre}</span>}

              <div className="video-stats">
                <span className="stat">
                  <Star size={13} className="stat-estrella" fill="currentColor" />
                  {rating ? `${rating.promedio} (${rating.total})` : "Sin votos"}
                </span>
                <span className="stat">
                  <Eye size={13} />
                  {formatearVisitas(v.visitas)} {v.visitas === 1 ? "visita" : "visitas"}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default VideoList;

import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { listarVideos, listarCategorias } from "../services/videoService";
import { listarConteos, conteosAMapa } from "../services/meGustaService";
import { SECCIONES } from "../config/secciones";
import VideoCard from "./VideoCard";
import { useIdioma } from "../context/IdiomaContext";
import "./VideoList.css";
import "./VideoStats.css";
import "./Secciones.css";

function VideoList() {
  const { t, tc } = useIdioma();
  const [params] = useSearchParams();
  const seccion = params.get("seccion") || "videos";
  const categoria = params.get("categoria") || "";

  const [videos, setVideos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [likes, setLikes] = useState({});
  const [cargando, setCargando] = useState(true);

  // Solo las categorías de la sección actual
  useEffect(() => {
    listarCategorias(seccion).then(({ data }) => setCategorias(data || []));
  }, [seccion]);

  useEffect(() => {
    setCargando(true);
    Promise.all([listarVideos({ seccion, categoria }), listarConteos()]).then(
      ([vids, conteos]) => {
        setVideos(vids.data || []);
        setLikes(conteosAMapa(conteos.data));
        setCargando(false);
      }
    );
  }, [seccion, categoria]);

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
            {t(`seccion.${s.clave}`)}
          </Link>
        ))}
      </nav>

      <div className="categorias-chips">
        <Link to={enlace(seccion, "")} className={!categoria ? "chip activo" : "chip"}>
          {t("lista.todas")}
        </Link>
        {categorias.map((c) => (
          <Link
            key={c.id}
            to={enlace(seccion, c.slug)}
            className={categoria === c.slug ? "chip activo" : "chip"}
          >
            {tc(c)}
          </Link>
        ))}
      </div>

      {cargando && <p className="video-vacio">{t("cargando")}</p>}

      {!cargando && videos.length === 0 && (
        <p className="video-vacio">{t("lista.vacio")}</p>
      )}

      <div className="video-grid">
        {videos.map((v) => (
          <VideoCard key={v.id} video={v} likes={likes[v.id] ?? 0} />
        ))}
      </div>
    </section>
  );
}

export default VideoList;

import { Link } from "react-router-dom";
import { Heart, Eye } from "lucide-react";
import { useIdioma } from "../context/IdiomaContext";
import Traducir from "./Traducir";
import { rutaVideo } from "../utils/enlaces";

const formatearVisitas = (n = 0) =>
  n >= 1000 ? `${(n / 1000).toFixed(1).replace(".0", "")} mil` : String(n);

function VideoCard({ video: v, likes = 0 }) {
  const { t, tc } = useIdioma();
  return (
    <article className="video-card">
      <Link to={rutaVideo(v)} className="video-card-enlace">
        <div className="video-thumbnail">
          {v.tipo === "imagen" ? (
            <img src={v.url_video} alt={v.titulo} loading="lazy" />
          ) : v.miniatura ? (
            <>
              <img src={v.miniatura} alt={v.titulo} loading="lazy" />
              <span>▶</span>
            </>
          ) : (
            <>
              <video src={`${v.url_video}#t=0.5`} preload="metadata" muted />
              <span>▶</span>
            </>
          )}
        </div>
        <h3>
          <Traducir texto={v.titulo} />
        </h3>
        <p>
          <Traducir texto={v.descripcion} />
        </p>
      </Link>

      {v.categorias && (
        <Link
          to={`/?seccion=${v.seccion}&categoria=${v.categorias.slug}`}
          className="video-etiqueta"
          title={t("card.verMas", { nombre: tc(v.categorias) })}
        >
          {tc(v.categorias)}
        </Link>
      )}

      <div className="video-stats">
        <span className="stat">
          <Heart size={13} className="stat-corazon" fill="currentColor" />
          {likes}
        </span>
        <span className="stat">
          <Eye size={13} />
          {t("visitas", { n: v.visitas ?? 0, num: formatearVisitas(v.visitas) })}
        </span>
      </div>
    </article>
  );
}

export default VideoCard;
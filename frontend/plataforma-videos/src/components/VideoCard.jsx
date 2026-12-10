import { Link } from "react-router-dom";
import { Star, Eye } from "lucide-react";

const formatearVisitas = (n = 0) =>
  n >= 1000 ? `${(n / 1000).toFixed(1).replace(".0", "")} mil` : String(n);

function VideoCard({ video: v, rating }) {
  return (
    <article className="video-card">
      <Link to={`/video/${v.id}`} className="video-card-enlace">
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
      </Link>

      {v.categorias && (
        <Link
          to={`/?seccion=${v.seccion}&categoria=${v.categorias.slug}`}
          className="video-etiqueta"
          title={`Ver más de ${v.categorias.nombre}`}
        >
          {v.categorias.nombre}
        </Link>
      )}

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
    </article>
  );
}

export default VideoCard;
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { obtenerVideo, incrementarVisitas } from "../services/videoService";
import MeGusta from "../components/MeGusta";
import Compartir from "../components/Compartir";
import Relacionados from "../components/Relacionados";
import Comentarios from "../components/Comentarios";
import { useIdioma } from "../context/IdiomaContext";
import Traducir from "../components/Traducir";
import "./Reproductor.css";
import "../components/Secciones.css";
import "../components/Buscador.css";

// La misma persona suma una sola visita por video cada VENTANA_MS (evita inflar al recargar).
// Para probar, pon VENTANA_MS = 0 y cada entrada contará.
const VENTANA_MS = 30 * 60 * 1000;
const enCurso = new Map();

function contarVisita(id) {
  if (enCurso.has(id)) return enCurso.get(id);

  const clave = `visita-${id}`;
  const ultima = Number(localStorage.getItem(clave) || 0);
  if (Date.now() - ultima < VENTANA_MS) return Promise.resolve();

  const promesa = incrementarVisitas(id)
    .then(({ error }) => {
      if (error) console.error("No se pudo contar la visita:", error.message);
      else localStorage.setItem(clave, String(Date.now()));
    })
    .finally(() => enCurso.delete(id));

  enCurso.set(id, promesa);
  return promesa;
}


function Reproductor() {
  const { id } = useParams();
  const { t, tc, locale } = useIdioma();
  const [video, setVideo] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let cancelado = false;
    window.scrollTo({ top: 0 }); // al pasar de un video a otro, vuelve arriba

    (async () => {
      // Primero se cuenta la visita y después se lee el video, así el número ya la incluye
      await contarVisita(id);
      const { data } = await obtenerVideo(id);
      if (!cancelado) {
        setVideo(data);
        setCargando(false);
      }
    })();

    return () => {
      cancelado = true;
    };
  }, [id]);

  if (cargando) return <p className="player-msg">{t("cargando")}</p>;
  if (!video) return <p className="player-msg">{t("rep.noEncontrado")}</p>;

  return (
    <div className="player-page">
      {video.tipo === "imagen" ? (
        <img className="player-imagen" src={video.url_video} alt={video.titulo} />
      ) : (
        <video className="player-video" src={video.url_video} controls autoPlay />
      )}

      <h2>
        <Traducir texto={video.titulo} />
      </h2>
      <p className="player-meta">
        <Link to={`/?seccion=${video.seccion}`}>{t(`seccion.${video.seccion}`)}</Link>
        {video.categorias && (
          <>
            {" · "}
            <Link to={`/?seccion=${video.seccion}&categoria=${video.categorias.slug}`}>
              {tc(video.categorias)}
            </Link>
          </>
        )}
        {" · "}
        {new Date(video.fecha_publicacion).toLocaleDateString(locale)}
        {" · "}
        {t("visitas", { n: video.visitas ?? 0, num: video.visitas ?? 0 })}
      </p>

      {video.palabras_clave?.length > 0 && (
        <div className="palabras-chips">
          {video.palabras_clave.map((p) => (
            <Link key={p} to={`/buscar?q=${encodeURIComponent(p)}`} className="chip">
              #{p}
            </Link>
          ))}
        </div>
      )}

      <div className="acciones-video">
        <MeGusta videoId={video.id} />
        <Compartir video={video} />
      </div>

      <p className="player-desc">
        <Traducir texto={video.descripcion} />
      </p>

      <Relacionados video={video} />

      <Comentarios videoId={video.id} />
    </div>
  );
}

export default Reproductor;
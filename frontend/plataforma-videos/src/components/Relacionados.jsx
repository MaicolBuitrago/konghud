import { useEffect, useState } from "react";
import { listarRelacionados } from "../services/videoService";
import { listarConteos, conteosAMapa } from "../services/meGustaService";
import { useIdioma } from "../context/IdiomaContext";
import VideoCard from "./VideoCard";
import "./VideoList.css";
import "./VideoStats.css";

// Otros de la misma categoría debajo del reproductor, para seguir viendo sin volver al inicio
function Relacionados({ video }) {
  const { t } = useIdioma();
  const [lista, setLista] = useState([]);
  const [likes, setLikes] = useState({});

  useEffect(() => {
    let vivo = true;
    Promise.all([listarRelacionados(video), listarConteos()]).then(([vids, conteos]) => {
      if (!vivo) return;
      setLista(vids);
      setLikes(conteosAMapa(conteos.data));
    });
    return () => {
      vivo = false;
    };
  }, [video.id, video.categoria_id, video.seccion]);

  if (lista.length === 0) return null;

  return (
    <section className="relacionados">
      <h3>{t("rep.relacionados")}</h3>
      <div className="video-grid">
        {lista.map((v) => (
          <VideoCard key={v.id} video={v} likes={likes[v.id] ?? 0} />
        ))}
      </div>
    </section>
  );
}

export default Relacionados;

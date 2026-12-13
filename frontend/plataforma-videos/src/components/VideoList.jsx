import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { listarVideos, listarCategorias, VIDEOS_POR_PAGINA } from "../services/videoService";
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
  const [cargando, setCargando] = useState(true); // primera carga de la lista
  const [cargandoMas, setCargandoMas] = useState(false); // carga de las siguientes tandas
  const [hayMas, setHayMas] = useState(true);
  const centinela = useRef(null);
  const ocupado = useRef(false); // evita pedir dos tandas a la vez
  const version = useRef(0); // si cambia la sección/categoría, se descartan respuestas viejas

  // Solo las categorías de la sección actual
  useEffect(() => {
    listarCategorias(seccion).then(({ data }) => setCategorias(data || []));
  }, [seccion]);

  // Cada vez que cambia la sección o la categoría se empieza de cero
  useEffect(() => {
    const miVersion = ++version.current;
    ocupado.current = true;
    setCargando(true);
    setVideos([]);
    setHayMas(true);

    Promise.all([
      listarVideos({ seccion, categoria, desde: 0 }),
      listarConteos(),
    ]).then(([vids, conteos]) => {
      if (miVersion !== version.current) return;
      const lista = vids.data || [];
      setVideos(lista);
      setHayMas(lista.length === VIDEOS_POR_PAGINA);
      setLikes(conteosAMapa(conteos.data));
      setCargando(false);
      ocupado.current = false;
    });
  }, [seccion, categoria]);

  // Trae la siguiente tanda y la agrega al final
  const cargarMas = useCallback(async () => {
    if (ocupado.current || !hayMas) return;
    ocupado.current = true;
    setCargandoMas(true);
    const miVersion = version.current;

    const { data } = await listarVideos({ seccion, categoria, desde: videos.length });
    if (miVersion !== version.current) return; // cambió el filtro mientras cargaba

    const nuevos = data || [];
    setVideos((prev) => {
      const ids = new Set(prev.map((v) => v.id));
      return [...prev, ...nuevos.filter((v) => !ids.has(v.id))]; // sin repetidos
    });
    setHayMas(nuevos.length === VIDEOS_POR_PAGINA);
    setCargandoMas(false);
    ocupado.current = false;
  }, [seccion, categoria, videos.length, hayMas]);

  // Cuando la persona se acerca al final de la lista, carga más
  useEffect(() => {
    const el = centinela.current;
    if (!el || cargando) return;
    const observador = new IntersectionObserver(
      ([entrada]) => entrada.isIntersecting && cargarMas(),
      { rootMargin: "400px" } // empieza a cargar un poco antes de llegar al final
    );
    observador.observe(el);
    return () => observador.disconnect();
  }, [cargarMas, cargando]);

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

      {/* Marca invisible: cuando entra en pantalla se piden más videos */}
      <div ref={centinela} style={{ height: 1 }} />
      {cargandoMas && <p className="video-vacio">{t("cargando")}</p>}
    </section>
  );
}

export default VideoList;
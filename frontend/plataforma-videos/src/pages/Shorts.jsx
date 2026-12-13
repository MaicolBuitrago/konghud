import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  Share2,
  Check,
  Volume2,
  VolumeX,
  Play,
  ChevronUp,
  ChevronDown,
  ArrowLeft,
} from "lucide-react";
import { listarVideos, incrementarVisitas } from "../services/videoService";
import {
  alternarMeGusta,
  yoDiMeGusta,
  obtenerConteo,
} from "../services/meGustaService";
import { useIdioma } from "../context/IdiomaContext";
import Traducir from "../components/Traducir";
import { rutaVideo, urlVideo } from "../utils/enlaces";
import "./Shorts.css";

const esMovil = () =>
  typeof navigator !== "undefined" &&
  !!navigator.share &&
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

const formatear = (n = 0) =>
  n >= 1000 ? `${(n / 1000).toFixed(1).replace(".0", "")} mil` : String(n);

// ---------- Me gusta compacto (sin cuenta, igual que en el reproductor) ----------
function LikeShort({ videoId }) {
  const { t } = useIdioma();
  const [total, setTotal] = useState(0);
  const [leGusta, setLeGusta] = useState(false);
  const [ocupado, setOcupado] = useState(false);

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
    const antes = { leGusta, total };
    setLeGusta(!leGusta);
    setTotal(Math.max(0, total + (leGusta ? -1 : 1)));

    const { data, error } = await alternarMeGusta(videoId);
    if (error) {
      setLeGusta(antes.leGusta);
      setTotal(antes.total);
    } else {
      setLeGusta(data === true);
      const { data: c } = await obtenerConteo(videoId);
      setTotal(Number(c?.[0]?.total ?? 0));
    }
    setOcupado(false);
  };

  return (
    <div className="short-accion">
      <button
        type="button"
        className={leGusta ? "short-btn activo" : "short-btn"}
        onClick={alternar}
        aria-pressed={leGusta}
        title={t("like.meGusta")}
      >
        <Heart size={24} fill={leGusta ? "currentColor" : "none"} />
      </button>
      <span>{formatear(total)}</span>
    </div>
  );
}

// ---------- Compartir compacto ----------
function CompartirShort({ video }) {
  const { t } = useIdioma();
  const [copiado, setCopiado] = useState(false);

  const compartir = async () => {
    const enlace = urlVideo(video);
    if (esMovil()) {
      try {
        await navigator.share({ title: video.titulo, url: enlace });
      } catch {
        // la persona cerró el menú
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(enlace);
    } catch {
      const campo = document.createElement("textarea");
      campo.value = enlace;
      document.body.appendChild(campo);
      campo.select();
      document.execCommand("copy");
      campo.remove();
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  return (
    <div className="short-accion">
      <button
        type="button"
        className="short-btn"
        onClick={compartir}
        title={copiado ? t("rep.enlaceCopiado") : t("rep.compartir")}
      >
        {copiado ? <Check size={24} /> : <Share2 size={24} />}
      </button>
      <span>{copiado ? t("rep.enlaceCopiado") : t("rep.compartir")}</span>
    </div>
  );
}

// ---------- Una pantalla del feed ----------
function ShortSlide({ video, indice, esActivo, cerca, silenciado, alSilenciar }) {
  const { t, tc } = useIdioma();
  const ref = useRef(null);
  const [pausado, setPausado] = useState(false);

  // Solo reproduce el que está en pantalla; los demás se detienen y vuelven al inicio
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (esActivo) {
      setPausado(false);
      const p = el.play();
      if (p) p.catch(() => setPausado(true)); // el navegador bloqueó la reproducción
    } else {
      el.pause();
      el.currentTime = 0;
    }
  }, [esActivo, cerca]);

  useEffect(() => {
    if (ref.current) ref.current.muted = silenciado;
  }, [silenciado, cerca]);

  const alternarReproduccion = () => {
    const el = ref.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setPausado(false);
    } else {
      el.pause();
      setPausado(true);
    }
  };

  return (
    <section className="short-slide" data-i={indice}>
      <div className="short-stage">
        {cerca && (
          <>
            <video
              ref={ref}
              src={video.url_video}
              poster={video.miniatura || undefined}
              loop
              playsInline
              muted={silenciado}
              preload={esActivo ? "auto" : "metadata"}
              onClick={alternarReproduccion}
            />

            {pausado && (
              <div className="short-pausa">
                <Play size={64} fill="currentColor" />
              </div>
            )}

            <div className="short-rail">
              <LikeShort videoId={video.id} />
              <CompartirShort video={video} />
              <div className="short-accion">
                <button
                  type="button"
                  className="short-btn"
                  onClick={alSilenciar}
                  title={silenciado ? t("shorts.activarSonido") : t("shorts.silenciar")}
                >
                  {silenciado ? <VolumeX size={24} /> : <Volume2 size={24} />}
                </button>
              </div>
            </div>

            <div className="short-info">
              {video.categorias && (
                <span className="short-etiqueta">{tc(video.categorias)}</span>
              )}
              <h3>
                <Traducir texto={video.titulo} />
              </h3>
              {video.descripcion && (
                <p>
                  <Traducir texto={video.descripcion} />
                </p>
              )}
              <Link to={rutaVideo(video)} className="short-completo">
                {t("shorts.verCompleto")} · {t("visitas", { n: video.visitas ?? 0, num: formatear(video.visitas) })}
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

// ---------- Página ----------
function Shorts() {
  const { t } = useIdioma();
  const [videos, setVideos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [activo, setActivo] = useState(0);
  const [silenciado, setSilenciado] = useState(true); // los navegadores exigen empezar sin sonido
  const [altoNavbar, setAltoNavbar] = useState(75);
  const feedRef = useRef(null);
  const contados = useRef(new Set());

  // Todos los videos (no imágenes) de cualquier sección, los más nuevos primero
  useEffect(() => {
    listarVideos().then(({ data }) => {
      setVideos((data || []).filter((v) => v.tipo === "video"));
      setCargando(false);
    });
  }, []);

  // En celular se oculta la barra superior (el CSS lo hace solo con esta clase)
  useEffect(() => {
    document.body.classList.add("modo-shorts");
    return () => document.body.classList.remove("modo-shorts");
  }, []);

  // El feed ocupa toda la pantalla bajo la barra superior (que cambia de alto en celular)
  useEffect(() => {
    const barra = document.querySelector(".navbar");
    const medir = () => setAltoNavbar(barra ? barra.offsetHeight : 75);
    medir();
    window.addEventListener("resize", medir);
    const obs = barra && "ResizeObserver" in window ? new ResizeObserver(medir) : null;
    if (obs) obs.observe(barra);
    return () => {
      window.removeEventListener("resize", medir);
      if (obs) obs.disconnect();
    };
  }, []);

  // Detecta qué video está en pantalla
  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;
    const obs = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((e) => {
          if (e.isIntersecting) setActivo(Number(e.target.dataset.i));
        });
      },
      { root: feed, threshold: 0.6 }
    );
    feed.querySelectorAll(".short-slide").forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [videos.length]);

  // Cuenta una visita por video visto en la sesión
  useEffect(() => {
    const v = videos[activo];
    if (!v || contados.current.has(v.id)) return;
    contados.current.add(v.id);
    incrementarVisitas(v.id);
  }, [activo, videos]);

  const ir = useCallback((dir) => {
    const feed = feedRef.current;
    if (feed) feed.scrollBy({ top: dir * feed.clientHeight, behavior: "smooth" });
  }, []);

  // Flechas del teclado en computador
  useEffect(() => {
    const alTeclear = (e) => {
      if (["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        ir(1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        ir(-1);
      }
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [ir]);

  if (cargando) return <p className="shorts-mensaje">{t("cargando")}</p>;
  if (videos.length === 0) return <p className="shorts-mensaje">{t("shorts.vacio")}</p>;

  return (
    <div className="shorts-page" style={{ "--nav-h": `${altoNavbar}px` }}>
      <div className="shorts-feed" ref={feedRef}>
        {videos.map((v, i) => (
          <ShortSlide
            key={v.id}
            video={v}
            indice={i}
            esActivo={i === activo}
            cerca={Math.abs(i - activo) <= 1}
            silenciado={silenciado}
            alSilenciar={() => setSilenciado((s) => !s)}
          />
        ))}
      </div>

      <Link to="/" className="short-btn shorts-volver" title={t("shorts.volver")}>
        <ArrowLeft size={22} />
      </Link>

      <div className="shorts-nav">
        <button
          type="button"
          className="short-btn"
          onClick={() => ir(-1)}
          disabled={activo === 0}
          title={t("shorts.anterior")}
        >
          <ChevronUp size={24} />
        </button>
        <button
          type="button"
          className="short-btn"
          onClick={() => ir(1)}
          disabled={activo === videos.length - 1}
          title={t("shorts.siguiente")}
        >
          <ChevronDown size={24} />
        </button>
      </div>
    </div>
  );
}

export default Shorts;

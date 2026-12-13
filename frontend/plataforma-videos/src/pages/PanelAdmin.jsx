import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Film, Image as ImageIcon, Trophy, Pencil, Trash2, ExternalLink, Eye, Search, Heart, MessageCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  listarVideos,
  listarCategorias,
  subirVideo,
  eliminarVideo,
  actualizarVideo,
  generarMiniatura,
  actualizarMiniatura,
  quitarMiniatura,
} from "../services/videoService";
import DropZone from "../components/DropZone";
import ChipsInput from "../components/ChipsInput";
import EditarModal from "../components/EditarModal";
import MiniaturaCampo from "../components/MiniaturaCampo";
import { useIdioma } from "../context/IdiomaContext";
import { rutaVideo } from "../utils/enlaces";
import { cargarEstadisticas } from "../services/statsService";
import "./PanelAdmin.css";

const MAX_MB = 50;

const SECCIONES = [
  { clave: "videos", nombre: "Videos", icono: Film, acepta: "video/*", ayuda: "panel.soloVideos" },
  { clave: "capturas", nombre: "Capturas", icono: ImageIcon, acepta: "image/*", ayuda: "panel.soloImagenes" },
  { clave: "logros", nombre: "Logros del clan", icono: Trophy, acepta: "image/*,video/*", ayuda: "panel.imagenesOVideos" },
];


function archivoValido(seccion, archivo) {
  const esVideo = archivo.type.startsWith("video/");
  const esImagen = archivo.type.startsWith("image/");
  if (seccion === "videos") return esVideo;
  if (seccion === "capturas") return esImagen;
  return esVideo || esImagen;
}

function PanelAdmin() {
  const { perfil, esAdmin } = useAuth();
  const { t, tc, locale } = useIdioma();
  const nombreSeccion = (clave) => t(`seccion.${clave}`);

  // Datos
  const [items, setItems] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);

  // Formulario de publicar
  const [seccion, setSeccion] = useState("videos");
  const [archivo, setArchivo] = useState(null);
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [categoriaId, setCategoriaId] = useState("");
  const [palabras, setPalabras] = useState([]);
  const [publicando, setPublicando] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const [miniaturaArchivo, setMiniaturaArchivo] = useState(null);
  const [stats, setStats] = useState({ likes: {}, comentarios: {} });
  const [orden, setOrden] = useState("recientes");
  const [generando, setGenerando] = useState(null); // { hecho, total } mientras corre

  // Lista
  const [filtroSeccion, setFiltroSeccion] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [editando, setEditando] = useState(null);

  const [aviso, setAviso] = useState(null); // { tipo: "ok" | "error", texto }

  const seccionActual = SECCIONES.find((s) => s.clave === seccion);

  // El admin ve todo; un creador solo ve (y gestiona) lo que él mismo subió
  const cargar = useCallback(async () => {
    const { data } = await listarVideos(esAdmin ? {} : { usuarioId: perfil?.id });
    setItems(data || []);
    setCargando(false);
    cargarEstadisticas().then(setStats);
  }, [esAdmin, perfil?.id]);

  useEffect(() => {
    cargar();
    listarCategorias().then(({ data }) => setCategorias(data || []));
  }, [cargar]);

  // La miniatura propia solo aplica a videos: si se quita el video, se quita también
  useEffect(() => {
    if (!archivo || !archivo.type.startsWith("video/")) setMiniaturaArchivo(null);
  }, [archivo]);

  // El aviso desaparece solo
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(t);
  }, [aviso]);

  const cambiarSeccion = (clave) => {
    setSeccion(clave);
    setCategoriaId("");
    if (archivo && !archivoValido(clave, archivo)) {
      setArchivo(null);
      setAviso({ tipo: "error", texto: t("panel.archivoNoCorresponde") });
    }
  };

  const elegirArchivo = (f) => {
    if (!f) return setArchivo(null);
    if (!archivoValido(seccion, f))
      return setAviso({ tipo: "error", texto: t("panel.enSeccion", { seccion: nombreSeccion(seccion), ayuda: t(seccionActual.ayuda).toLowerCase() }) });
    if (f.size > MAX_MB * 1024 * 1024)
      return setAviso({ tipo: "error", texto: t("panel.superaMb", { mb: MAX_MB }) });
    setArchivo(f);
    // Si no hay título, sugiere uno a partir del nombre del archivo
    if (!titulo) setTitulo(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
  };

  const publicar = async (e) => {
    e.preventDefault();
    if (!archivo) return setAviso({ tipo: "error", texto: t("panel.selecciona") });
    if (!titulo.trim()) return setAviso({ tipo: "error", texto: t("panel.escribeTitulo") });

    setPublicando(true);
    const { error } = await subirVideo({
      archivo,
      titulo: titulo.trim(),
      descripcion: descripcion.trim(),
      categoriaId,
      seccion,
      palabrasClave: palabras,
      usuarioId: perfil.id,
      onProgreso: setProgreso,
      miniaturaArchivo,
    });
    setPublicando(false);
    setProgreso(0);

    if (error) return setAviso({ tipo: "error", texto: error.message });

    setArchivo(null);
    setMiniaturaArchivo(null);
    setTitulo("");
    setDescripcion("");
    setCategoriaId("");
    setPalabras([]);
    setAviso({ tipo: "ok", texto: t("panel.publicadoOk") });
    cargar();
  };

  const borrar = async (v) => {
    if (!window.confirm(t("panel.confirmarEliminar", { titulo: v.titulo }))) return;
    const { error } = await eliminarVideo(v);
    if (error) return setAviso({ tipo: "error", texto: error.message });
    setAviso({ tipo: "ok", texto: t("panel.eliminado") });
    cargar();
  };

  // Videos publicados antes de que existieran las miniaturas
  const sinMiniatura = useMemo(
    () => items.filter((v) => v.tipo !== "imagen" && !v.miniatura),
    [items]
  );

  const generarFaltantes = async () => {
    const lista = [...sinMiniatura];
    let ok = 0;
    let fallos = 0;
    setGenerando({ hecho: 0, total: lista.length });

    // Uno por uno, para no saturar al navegador ni a la conexión
    for (const v of lista) {
      const { error } = await generarMiniatura(v);
      if (error) fallos += 1;
      else ok += 1;
      setGenerando({ hecho: ok + fallos, total: lista.length });
    }

    setGenerando(null);
    await cargar();
    setAviso({
      tipo: fallos ? "error" : "ok",
      texto: t("panel.miniaturasListas", { ok, fallos }),
    });
  };

  const guardarEdicion = async ({ miniaturaArchivo: nueva, quitarMiniatura: quitar, ...datos }) => {
    const { error } = await actualizarVideo(editando.id, datos);
    if (error) return { error };

    if (nueva) {
      const res = await actualizarMiniatura(editando, nueva);
      if (res.error) {
        cargar();
        return { error: res.error };
      }
    } else if (quitar) {
      const res = await quitarMiniatura(editando);
      if (res.error) {
        cargar();
        return { error: res.error };
      }
    }
    setEditando(null);
    setAviso({ tipo: "ok", texto: t("panel.guardado") });
    cargar();
    return {};
  };

  const categoriasDeSeccion = categorias.filter((c) => c.seccion === seccion);

  const conteo = useMemo(() => {
    const c = {};
    items.forEach((v) => (c[v.seccion] = (c[v.seccion] || 0) + 1));
    return c;
  }, [items]);

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const lista = items.filter((v) => {
      if (filtroSeccion && v.seccion !== filtroSeccion) return false;
      if (!q) return true;
      const texto = `${v.titulo} ${v.descripcion || ""} ${(v.palabras_clave || []).join(" ")}`.toLowerCase();
      return texto.includes(q);
    });

    const valor = {
      masVistos: (v) => v.visitas || 0,
      masGustados: (v) => stats.likes[v.id] || 0,
      masComentados: (v) => stats.comentarios[v.id] || 0,
    }[orden];
    if (valor) lista.sort((x, y) => valor(y) - valor(x));
    return lista;
  }, [items, filtroSeccion, busqueda, orden, stats]);

  // Totales de lo que gestiona esta persona (el admin ve todo; un creador, lo suyo)
  const totales = useMemo(
    () => ({
      publicaciones: items.length,
      visitas: items.reduce((suma, v) => suma + (v.visitas || 0), 0),
      likes: items.reduce((suma, v) => suma + (stats.likes[v.id] || 0), 0),
      comentarios: items.reduce((suma, v) => suma + (stats.comentarios[v.id] || 0), 0),
    }),
    [items, stats]
  );

  const num = (n) => Number(n || 0).toLocaleString(locale);

  return (
    <div className="panel-page">
      <header className="panel-header">
        <h2>{t(esAdmin ? "panel.titulo" : "panel.tituloCreador")}</h2>
        <p>{t(esAdmin ? "panel.subtitulo" : "panel.subtituloCreador")}</p>
      </header>

      {aviso && <div className={`panel-aviso ${aviso.tipo}`}>{aviso.texto}</div>}

      <div className="stats-resumen">
        <div className="panel-card stat-card">
          <Film size={18} />
          <strong>{num(totales.publicaciones)}</strong>
          <span>{t("stats.publicaciones")}</span>
        </div>
        <div className="panel-card stat-card">
          <Eye size={18} />
          <strong>{num(totales.visitas)}</strong>
          <span>{t("stats.visitas")}</span>
        </div>
        <div className="panel-card stat-card">
          <Heart size={18} />
          <strong>{num(totales.likes)}</strong>
          <span>{t("stats.meGusta")}</span>
        </div>
        <div className="panel-card stat-card">
          <MessageCircle size={18} />
          <strong>{num(totales.comentarios)}</strong>
          <span>{t("stats.comentarios")}</span>
        </div>
      </div>

      <div className="panel-grid">
        {/* ---------- IZQUIERDA: publicar ---------- */}
        <form className="panel-card panel-publicar" onSubmit={publicar}>
          <h3>{t("panel.publicar")}</h3>

          <div className="segmentado">
            {SECCIONES.map((s) => {
              const Icono = s.icono;
              return (
                <button
                  key={s.clave}
                  type="button"
                  className={seccion === s.clave ? "segmento activo" : "segmento"}
                  onClick={() => cambiarSeccion(s.clave)}
                >
                  <Icono size={16} />
                  {nombreSeccion(s.clave)}
                </button>
              );
            })}
          </div>

          <DropZone
            archivo={archivo}
            acepta={seccionActual.acepta}
            ayuda={t(seccionActual.ayuda)}
            maxMb={MAX_MB}
            onSelect={elegirArchivo}
          />

          {archivo?.type.startsWith("video/") && (
            <MiniaturaCampo
              archivo={miniaturaArchivo}
              onSelect={setMiniaturaArchivo}
              onError={(texto) => setAviso({ tipo: "error", texto })}
            />
          )}

          <label className="campo">
            <span>{t("panel.campoTitulo")}</span>
            <input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder={t("panel.tituloPh")}
              maxLength={120}
            />
          </label>

          <label className="campo">
            <span>{t("panel.desc")}</span>
            <textarea
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder={t("panel.descPh")}
              rows={3}
            />
          </label>

          <label className="campo">
            <span>{t("panel.etiqueta")}</span>
            <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
              <option value="">{t("panel.sinCategoria")}</option>
              {categoriasDeSeccion.map((c) => (
                <option key={c.id} value={c.id}>
                  {tc(c)}
                </option>
              ))}
            </select>
          </label>

          <div className="campo">
            <span>{t("panel.palabras")}</span>
            <ChipsInput value={palabras} onChange={setPalabras} />
            <small>{t("panel.palabrasAyuda")}</small>
          </div>

          <button type="submit" className="btn-primario" disabled={publicando}>
            {publicando ? `${t("panel.subiendo")} ${progreso}%` : t("panel.btnPublicar")}
          </button>

          {publicando && (
            <div className="subida-progreso" role="progressbar" aria-valuenow={progreso} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${progreso}%` }} />
            </div>
          )}
        </form>

        {/* ---------- DERECHA: lista ---------- */}
        <section className="panel-card panel-lista">
          <div className="lista-cabecera">
            <h3>{t("panel.publicaciones", { n: items.length })}</h3>
            <div className="lista-buscador">
              <Search size={15} />
              <input
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder={t("panel.filtrar")}
              />
            </div>
          </div>

          <div className="miniaturas-barra">
            {sinMiniatura.length > 0 || generando ? (
              <button
                type="button"
                className="btn-secundario"
                onClick={generarFaltantes}
                disabled={!!generando}
              >
                {generando
                  ? t("panel.generandoMiniaturas", { hecho: generando.hecho, total: generando.total })
                  : t("panel.generarMiniaturas", { n: sinMiniatura.length })}
              </button>
            ) : (
              <small>{t("panel.miniaturasAlDia")}</small>
            )}
          </div>

          <div className="lista-filtros">
            <button
              className={!filtroSeccion ? "pildora activa" : "pildora"}
              onClick={() => setFiltroSeccion("")}
            >
              {t("panel.todoN", { n: items.length })}
            </button>
            {SECCIONES.map((s) => (
              <button
                key={s.clave}
                className={filtroSeccion === s.clave ? "pildora activa" : "pildora"}
                onClick={() => setFiltroSeccion(filtroSeccion === s.clave ? "" : s.clave)}
              >
                {nombreSeccion(s.clave)} ({conteo[s.clave] || 0})
              </button>
            ))}
          </div>

          <label className="lista-orden">
            {t("stats.orden")}
            <select value={orden} onChange={(e) => setOrden(e.target.value)}>
              <option value="recientes">{t("stats.recientes")}</option>
              <option value="masVistos">{t("stats.masVistos")}</option>
              <option value="masGustados">{t("stats.masGustados")}</option>
              <option value="masComentados">{t("stats.masComentados")}</option>
            </select>
          </label>

          {cargando && <p className="lista-vacia">{t("cargando")}</p>}
          {!cargando && visibles.length === 0 && (
            <p className="lista-vacia">{t("panel.vacia")}</p>
          )}

          <div className="lista-items">
            {visibles.map((v) => (
              <article key={v.id} className="panel-item">
                <div className="item-media">
                  {v.tipo === "imagen" ? (
                    <img src={v.url_video} alt={v.titulo} loading="lazy" />
                  ) : v.miniatura ? (
                    <img src={v.miniatura} alt={v.titulo} loading="lazy" />
                  ) : (
                    <video src={`${v.url_video}#t=0.5`} preload="metadata" muted />
                  )}
                </div>

                <div className="item-info">
                  <h4 title={v.titulo}>{v.titulo}</h4>
                  <div className="item-meta">
                    <span className="insignia">{nombreSeccion(v.seccion)}</span>
                    {v.categorias && <span className="insignia etiqueta">{tc(v.categorias)}</span>}
                    <span className="item-visitas" title={t("stats.visitas")}>
                      <Eye size={12} /> {num(v.visitas)}
                    </span>
                    <span className="item-visitas" title={t("stats.meGusta")}>
                      <Heart size={12} /> {num(stats.likes[v.id])}
                    </span>
                    <span className="item-visitas" title={t("stats.comentarios")}>
                      <MessageCircle size={12} /> {num(stats.comentarios[v.id])}
                    </span>
                  </div>
                  {v.descripcion && <p>{v.descripcion}</p>}
                  <div className="item-palabras">
                    {v.palabras_clave?.length > 0 ? (
                      v.palabras_clave.map((p) => <span key={p}>#{p}</span>)
                    ) : (
                      <em>{t("panel.sinPalabras")}</em>
                    )}
                  </div>
                </div>

                <div className="item-acciones">
                  <Link to={rutaVideo(v)} className="icono-btn" title={t("panel.ver")}>
                    <ExternalLink size={16} />
                  </Link>
                  <button className="icono-btn" title={t("panel.editar")} onClick={() => setEditando(v)}>
                    <Pencil size={16} />
                  </button>
                  <button className="icono-btn peligro" title={t("panel.eliminar")} onClick={() => borrar(v)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {editando && (
        <EditarModal
          video={editando}
          categorias={categorias}
          nombreSeccion={nombreSeccion(editando.seccion)}
          onClose={() => setEditando(null)}
          onGuardar={guardarEdicion}
        />
      )}
    </div>
  );
}

export default PanelAdmin;
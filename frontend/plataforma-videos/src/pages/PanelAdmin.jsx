import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Film, Image as ImageIcon, Trophy, Pencil, Trash2, ExternalLink, Eye, Search } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  listarVideos,
  listarCategorias,
  subirVideo,
  eliminarVideo,
  actualizarVideo,
} from "../services/videoService";
import DropZone from "../components/DropZone";
import ChipsInput from "../components/ChipsInput";
import EditarModal from "../components/EditarModal";
import { useIdioma } from "../context/IdiomaContext";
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
  const { t, tc } = useIdioma();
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
  }, [esAdmin, perfil?.id]);

  useEffect(() => {
    cargar();
    listarCategorias().then(({ data }) => setCategorias(data || []));
  }, [cargar]);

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
    });
    setPublicando(false);

    if (error) return setAviso({ tipo: "error", texto: error.message });

    setArchivo(null);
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

  const guardarEdicion = async (datos) => {
    const { error } = await actualizarVideo(editando.id, datos);
    if (error) return { error };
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
    return items.filter((v) => {
      if (filtroSeccion && v.seccion !== filtroSeccion) return false;
      if (!q) return true;
      const texto = `${v.titulo} ${v.descripcion || ""} ${(v.palabras_clave || []).join(" ")}`.toLowerCase();
      return texto.includes(q);
    });
  }, [items, filtroSeccion, busqueda]);

  return (
    <div className="panel-page">
      <header className="panel-header">
        <h2>{t(esAdmin ? "panel.titulo" : "panel.tituloCreador")}</h2>
        <p>{t(esAdmin ? "panel.subtitulo" : "panel.subtituloCreador")}</p>
      </header>

      {aviso && <div className={`panel-aviso ${aviso.tipo}`}>{aviso.texto}</div>}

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
            {publicando ? t("panel.subiendo") : t("panel.btnPublicar")}
          </button>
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
                  ) : (
                    <video src={`${v.url_video}#t=0.5`} preload="metadata" muted />
                  )}
                </div>

                <div className="item-info">
                  <h4 title={v.titulo}>{v.titulo}</h4>
                  <div className="item-meta">
                    <span className="insignia">{nombreSeccion(v.seccion)}</span>
                    {v.categorias && <span className="insignia etiqueta">{tc(v.categorias)}</span>}
                    <span className="item-visitas">
                      <Eye size={12} /> {v.visitas ?? 0}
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
                  <Link to={`/video/${v.id}`} className="icono-btn" title={t("panel.ver")}>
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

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
import "./PanelAdmin.css";

const MAX_MB = 50;

const SECCIONES = [
  { clave: "videos", nombre: "Videos", icono: Film, acepta: "video/*", ayuda: "Solo videos" },
  { clave: "capturas", nombre: "Capturas", icono: ImageIcon, acepta: "image/*", ayuda: "Solo imágenes" },
  { clave: "logros", nombre: "Logros del clan", icono: Trophy, acepta: "image/*,video/*", ayuda: "Imágenes o videos" },
];

const nombreSeccion = (clave) => SECCIONES.find((s) => s.clave === clave)?.nombre || clave;

function archivoValido(seccion, archivo) {
  const esVideo = archivo.type.startsWith("video/");
  const esImagen = archivo.type.startsWith("image/");
  if (seccion === "videos") return esVideo;
  if (seccion === "capturas") return esImagen;
  return esVideo || esImagen;
}

function PanelAdmin() {
  const { perfil } = useAuth();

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

  const cargar = useCallback(async () => {
    const { data } = await listarVideos();
    setItems(data || []);
    setCargando(false);
  }, []);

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
      setAviso({ tipo: "error", texto: "Ese archivo no corresponde a la sección elegida" });
    }
  };

  const elegirArchivo = (f) => {
    if (!f) return setArchivo(null);
    if (!archivoValido(seccion, f))
      return setAviso({ tipo: "error", texto: `En ${nombreSeccion(seccion)}: ${seccionActual.ayuda.toLowerCase()}` });
    if (f.size > MAX_MB * 1024 * 1024)
      return setAviso({ tipo: "error", texto: `El archivo supera los ${MAX_MB} MB` });
    setArchivo(f);
    // Si no hay título, sugiere uno a partir del nombre del archivo
    if (!titulo) setTitulo(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
  };

  const publicar = async (e) => {
    e.preventDefault();
    if (!archivo) return setAviso({ tipo: "error", texto: "Selecciona un archivo" });
    if (!titulo.trim()) return setAviso({ tipo: "error", texto: "Escribe un título" });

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
    setAviso({ tipo: "ok", texto: "Publicado correctamente" });
    cargar();
  };

  const borrar = async (v) => {
    if (!window.confirm(`¿Eliminar "${v.titulo}"? Esta acción no se puede deshacer.`)) return;
    const { error } = await eliminarVideo(v);
    if (error) return setAviso({ tipo: "error", texto: error.message });
    setAviso({ tipo: "ok", texto: "Eliminado" });
    cargar();
  };

  const guardarEdicion = async (datos) => {
    const { error } = await actualizarVideo(editando.id, datos);
    if (error) return { error };
    setEditando(null);
    setAviso({ tipo: "ok", texto: "Cambios guardados" });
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
        <h2>Panel administrativo</h2>
        <p>Publica contenido nuevo y gestiona lo que ya está en la plataforma.</p>
      </header>

      {aviso && <div className={`panel-aviso ${aviso.tipo}`}>{aviso.texto}</div>}

      <div className="panel-grid">
        {/* ---------- IZQUIERDA: publicar ---------- */}
        <form className="panel-card panel-publicar" onSubmit={publicar}>
          <h3>Publicar contenido</h3>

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
                  {s.nombre}
                </button>
              );
            })}
          </div>

          <DropZone
            archivo={archivo}
            acepta={seccionActual.acepta}
            ayuda={seccionActual.ayuda}
            maxMb={MAX_MB}
            onSelect={elegirArchivo}
          />

          <label className="campo">
            <span>Título</span>
            <input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ponle un buen título"
              maxLength={120}
            />
          </label>

          <label className="campo">
            <span>Descripción</span>
            <textarea
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Cuenta de qué trata (opcional)"
              rows={3}
            />
          </label>

          <label className="campo">
            <span>Etiqueta (categoría)</span>
            <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
              <option value="">Sin categoría</option>
              {categoriasDeSeccion.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </label>

          <div className="campo">
            <span>Palabras clave</span>
            <ChipsInput value={palabras} onChange={setPalabras} />
            <small>Ayudan a que lo encuentren en el buscador. Enter o coma para agregar.</small>
          </div>

          <button type="submit" className="btn-primario" disabled={publicando}>
            {publicando ? "Subiendo, espera..." : "Publicar"}
          </button>
        </form>

        {/* ---------- DERECHA: lista ---------- */}
        <section className="panel-card panel-lista">
          <div className="lista-cabecera">
            <h3>Publicaciones ({items.length})</h3>
            <div className="lista-buscador">
              <Search size={15} />
              <input
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Filtrar por título o palabra clave"
              />
            </div>
          </div>

          <div className="lista-filtros">
            <button
              className={!filtroSeccion ? "pildora activa" : "pildora"}
              onClick={() => setFiltroSeccion("")}
            >
              Todo ({items.length})
            </button>
            {SECCIONES.map((s) => (
              <button
                key={s.clave}
                className={filtroSeccion === s.clave ? "pildora activa" : "pildora"}
                onClick={() => setFiltroSeccion(filtroSeccion === s.clave ? "" : s.clave)}
              >
                {s.nombre} ({conteo[s.clave] || 0})
              </button>
            ))}
          </div>

          {cargando && <p className="lista-vacia">Cargando...</p>}
          {!cargando && visibles.length === 0 && (
            <p className="lista-vacia">No hay publicaciones para mostrar.</p>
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
                    {v.categorias && <span className="insignia etiqueta">{v.categorias.nombre}</span>}
                    <span className="item-visitas">
                      <Eye size={12} /> {v.visitas ?? 0}
                    </span>
                  </div>
                  {v.descripcion && <p>{v.descripcion}</p>}
                  <div className="item-palabras">
                    {v.palabras_clave?.length > 0 ? (
                      v.palabras_clave.map((p) => <span key={p}>#{p}</span>)
                    ) : (
                      <em>Sin palabras clave</em>
                    )}
                  </div>
                </div>

                <div className="item-acciones">
                  <Link to={`/video/${v.id}`} className="icono-btn" title="Ver">
                    <ExternalLink size={16} />
                  </Link>
                  <button className="icono-btn" title="Editar" onClick={() => setEditando(v)}>
                    <Pencil size={16} />
                  </button>
                  <button className="icono-btn peligro" title="Eliminar" onClick={() => borrar(v)}>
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

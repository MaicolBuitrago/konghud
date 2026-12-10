import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  listarVideos,
  listarCategorias,
  subirVideo,
  eliminarVideo,
  parsearPalabras,
  actualizarPalabrasClave,
} from "../services/videoService";
import "./PanelAdmin.css";
import "../components/Secciones.css";
import "../components/Buscador.css";

const MAX_MB = 50;

const SECCIONES = [
  { clave: "videos", nombre: "Videos", acepta: "video/*" },
  { clave: "capturas", nombre: "Capturas", acepta: "image/*" },
  { clave: "logros", nombre: "Logros del clan", acepta: "image/*,video/*" },
];

function PanelAdmin() {
  const { perfil } = useAuth();
  const [videos, setVideos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [seccion, setSeccion] = useState("videos");
  const [categoriaId, setCategoriaId] = useState("");
  const [palabras, setPalabras] = useState("");
  const [archivo, setArchivo] = useState(null);
  const [preview, setPreview] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [subiendo, setSubiendo] = useState(false);

  const seccionActual = SECCIONES.find((s) => s.clave === seccion);

  const cargar = async () => {
    const { data } = await listarVideos();
    setVideos(data || []);
  };

  useEffect(() => {
    cargar();
  }, []);

  // Al cambiar de sección, se cargan sus categorías y se limpia la elegida
  useEffect(() => {
    setCategoriaId("");
    listarCategorias(seccion).then(({ data }) => setCategorias(data || []));
  }, [seccion]);

  // Vista previa de la imagen seleccionada
  useEffect(() => {
    if (!archivo || !archivo.type.startsWith("image/")) return setPreview("");
    const url = URL.createObjectURL(archivo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [archivo]);

  const enviar = async (e) => {
    e.preventDefault();
    setMensaje("");

    if (!archivo) return setMensaje("Selecciona un archivo");
    if (archivo.size > MAX_MB * 1024 * 1024)
      return setMensaje(`El archivo supera los ${MAX_MB} MB`);
    if (seccion === "videos" && !archivo.type.startsWith("video/"))
      return setMensaje("En la sección Videos solo se pueden subir videos");
    if (seccion === "capturas" && !archivo.type.startsWith("image/"))
      return setMensaje("En la sección Capturas solo se pueden subir imágenes");

    setSubiendo(true);
    const { error } = await subirVideo({
      archivo,
      titulo,
      descripcion,
      categoriaId,
      seccion,
      palabrasClave: parsearPalabras(palabras),
      usuarioId: perfil.id,
    });
    setSubiendo(false);

    if (error) return setMensaje(error.message);

    setTitulo("");
    setDescripcion("");
    setCategoriaId("");
    setPalabras("");
    setArchivo(null);
    e.target.reset();
    setMensaje("Publicado correctamente");
    cargar();
  };

  const borrar = async (video) => {
    if (!window.confirm(`¿Eliminar "${video.titulo}"?`)) return;
    const { error } = await eliminarVideo(video);
    if (error) return setMensaje(error.message);
    cargar();
  };

  const editarPalabras = async (video) => {
    const actual = (video.palabras_clave || []).join(", ");
    const nuevo = window.prompt("Palabras clave (separadas por coma):", actual);
    if (nuevo === null) return;
    const { error } = await actualizarPalabrasClave(video.id, parsearPalabras(nuevo));
    if (error) return setMensaje(error.message);
    cargar();
  };

  const nombreSeccion = (clave) => SECCIONES.find((s) => s.clave === clave)?.nombre;

  return (
    <div className="admin-page">
      <h2>Panel administrativo</h2>

      <form className="admin-form" onSubmit={enviar}>
        <h3>Publicar contenido</h3>

        <div className="admin-fila">
          <select value={seccion} onChange={(e) => setSeccion(e.target.value)}>
            {SECCIONES.map((s) => (
              <option key={s.clave} value={s.clave}>
                {s.nombre}
              </option>
            ))}
          </select>

          <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
            <option value="">Sin categoría</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </div>

        <input
          type="text"
          placeholder="Título"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          required
        />
        <textarea
          placeholder="Descripción"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          rows={3}
        />
        <input
          type="text"
          placeholder="Palabras clave separadas por coma (ej: gameplay, clan, risa)"
          value={palabras}
          onChange={(e) => setPalabras(e.target.value)}
        />
        <input
          type="file"
          accept={seccionActual.acepta}
          onChange={(e) => setArchivo(e.target.files[0])}
        />
        {preview && <img className="admin-preview" src={preview} alt="Vista previa" />}

        {mensaje && <p className="admin-mensaje">{mensaje}</p>}

        <button type="submit" disabled={subiendo}>
          {subiendo ? "Subiendo..." : "Publicar"}
        </button>
      </form>

      <h3>Publicaciones ({videos.length})</h3>
      <div className="admin-lista">
        {videos.map((v) => (
          <div key={v.id} className="admin-item">
            <div>
              <strong>{v.titulo}</strong>
              <span>
                {nombreSeccion(v.seccion)}
                {v.categorias && ` · ${v.categorias.nombre}`}
              </span>
              <small className="admin-palabras">
                {v.palabras_clave?.length > 0
                  ? v.palabras_clave.map((p) => `#${p}`).join(" ")
                  : "Sin palabras clave"}
              </small>
            </div>
            <div className="admin-acciones">
              <button onClick={() => editarPalabras(v)}>Palabras clave</button>
              <button onClick={() => borrar(v)}>Eliminar</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default PanelAdmin;

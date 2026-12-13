import { useEffect, useState } from "react";
import { X } from "lucide-react";
import ChipsInput from "./ChipsInput";
import MiniaturaCampo from "./MiniaturaCampo";
import { useIdioma } from "../context/IdiomaContext";

function EditarModal({ video, categorias, nombreSeccion, onClose, onGuardar }) {
  const { t, tc } = useIdioma();
  const [titulo, setTitulo] = useState(video.titulo);
  const [descripcion, setDescripcion] = useState(video.descripcion || "");
  const [categoriaId, setCategoriaId] = useState(video.categoria_id ? String(video.categoria_id) : "");
  const [palabras, setPalabras] = useState(video.palabras_clave || []);
  const [miniaturaNueva, setMiniaturaNueva] = useState(null);
  const [quitarMiniatura, setQuitarMiniatura] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const cerrar = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", cerrar);
    return () => window.removeEventListener("keydown", cerrar);
  }, [onClose]);

  const opciones = categorias.filter((c) => c.seccion === video.seccion);

  const guardar = async (e) => {
    e.preventDefault();
    if (!titulo.trim()) return setError(t("modal.tituloVacio"));
    setError("");
    setGuardando(true);
    const res = await onGuardar({
      titulo: titulo.trim(),
      descripcion: descripcion.trim(),
      categoriaId,
      palabrasClave: palabras,
      miniaturaArchivo: miniaturaNueva,
      quitarMiniatura: quitarMiniatura && !miniaturaNueva,
    });
    setGuardando(false);
    if (res?.error) setError(res.error.message);
  };

  return (
    <div className="modal-fondo" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={guardar}>
        <div className="modal-cabecera">
          <div>
            <h3>{t("modal.titulo")}</h3>
            <small>{nombreSeccion}</small>
          </div>
          <button type="button" className="icono-btn" onClick={onClose} title={t("modal.cerrar")}>
            <X size={18} />
          </button>
        </div>

        <label className="campo">
          <span>{t("panel.campoTitulo")}</span>
          <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120} required />
        </label>

        <label className="campo">
          <span>{t("panel.desc")}</span>
          <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} rows={4} />
        </label>

        <label className="campo">
          <span>{t("panel.etiqueta")}</span>
          <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
            <option value="">{t("panel.sinCategoria")}</option>
            {opciones.map((c) => (
              <option key={c.id} value={c.id}>
                {tc(c)}
              </option>
            ))}
          </select>
        </label>

        <div className="campo">
          <span>{t("panel.palabras")}</span>
          <ChipsInput value={palabras} onChange={setPalabras} />
        </div>

        {video.tipo !== "imagen" && (
          <MiniaturaCampo
            archivo={miniaturaNueva}
            actual={video.miniatura}
            onSelect={(f) => {
              setMiniaturaNueva(f);
              if (f) setQuitarMiniatura(false); // si elige una nueva, ya no hay nada que quitar
            }}
            quitada={quitarMiniatura}
            onQuitar={setQuitarMiniatura}
            onError={setError}
          />
        )}

        {error && <p className="panel-error">{error}</p>}

        <div className="modal-acciones">
          <button type="button" className="btn-secundario" onClick={onClose}>
            {t("modal.cancelar")}
          </button>
          <button type="submit" className="btn-primario" disabled={guardando}>
            {guardando ? t("modal.guardando") : t("modal.guardar")}
          </button>
        </div>
      </form>
    </div>
  );
}

export default EditarModal;
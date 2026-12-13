import { useEffect, useRef, useState } from "react";
import { ImagePlus, Trash2, Undo2, X } from "lucide-react";
import { useIdioma } from "../context/IdiomaContext";

const MAX_MB = 5;

// Campo para elegir una miniatura propia (opcional). Se usa al publicar y al editar.
// archivo: la imagen recién elegida · actual: la miniatura que ya tiene la publicación
// quitada / onQuitar: permiten marcar la miniatura actual para borrarla al guardar (solo al editar)
function MiniaturaCampo({ archivo, actual, onSelect, onError, quitada = false, onQuitar }) {
  const { t } = useIdioma();
  const inputRef = useRef(null);
  const [vista, setVista] = useState("");

  useEffect(() => {
    if (!archivo) return setVista("");
    const u = URL.createObjectURL(archivo);
    setVista(u);
    return () => URL.revokeObjectURL(u);
  }, [archivo]);

  const elegir = (f) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return onError?.(t("mini.soloImagen"));
    if (f.size > MAX_MB * 1024 * 1024) return onError?.(t("mini.pesada", { mb: MAX_MB }));
    onSelect(f);
  };

  const imagen = vista || (quitada ? "" : actual);
  const hayActual = !!actual && !quitada;

  return (
    <div className="campo mini-campo">
      <span>{t("mini.titulo")}</span>

      <div className="mini-fila">
        <div className="mini-vista">
          {imagen ? (
            <img src={imagen} alt="" />
          ) : (
            <small>{quitada ? t("mini.seQuitara") : t("mini.auto")}</small>
          )}
        </div>

        <div className="mini-botones">
          <button type="button" className="btn-secundario" onClick={() => inputRef.current?.click()}>
            <ImagePlus size={16} />
            {archivo || hayActual ? t("mini.cambiar") : t("mini.elegir")}
          </button>
          {archivo && (
            <button type="button" className="btn-secundario" onClick={() => onSelect(null)}>
              <X size={16} />
              {t("mini.quitar")}
            </button>
          )}
          {!archivo && hayActual && onQuitar && (
            <button type="button" className="btn-secundario" onClick={() => onQuitar(true)}>
              <Trash2 size={16} />
              {t("mini.quitarActual")}
            </button>
          )}
          {!archivo && quitada && onQuitar && (
            <button type="button" className="btn-secundario" onClick={() => onQuitar(false)}>
              <Undo2 size={16} />
              {t("mini.deshacer")}
            </button>
          )}
        </div>
      </div>

      <small>{t("mini.ayuda", { mb: MAX_MB })}</small>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files[0];
          e.target.value = "";
          elegir(f);
        }}
      />
    </div>
  );
}

export default MiniaturaCampo;
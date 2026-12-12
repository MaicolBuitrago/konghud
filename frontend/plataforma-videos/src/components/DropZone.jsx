import { useEffect, useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import { useIdioma } from "../context/IdiomaContext";

const mb = (bytes) => (bytes / 1024 / 1024).toFixed(1);

// Zona para arrastrar o elegir un archivo, con vista previa
function DropZone({ archivo, acepta, ayuda, maxMb, onSelect }) {
  const { t } = useIdioma();
  const inputRef = useRef(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [url, setUrl] = useState("");

  useEffect(() => {
    if (!archivo) return setUrl("");
    const u = URL.createObjectURL(archivo);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [archivo]);

  const soltar = (e) => {
    e.preventDefault();
    setArrastrando(false);
    const f = e.dataTransfer.files[0];
    if (f) onSelect(f);
  };

  if (archivo) {
    const esImagen = archivo.type.startsWith("image/");
    return (
      <div className="dz-preview">
        {esImagen ? (
          <img src={url} alt={t("dz.vista")} />
        ) : (
          <video src={url} controls muted />
        )}
        <div className="dz-info">
          <span title={archivo.name}>{archivo.name}</span>
          <small>{mb(archivo.size)} MB</small>
          <button type="button" onClick={() => onSelect(null)} title={t("dz.quitar")}>
            <X size={16} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={arrastrando ? "dz dz-activa" : "dz"}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setArrastrando(true);
      }}
      onDragLeave={() => setArrastrando(false)}
      onDrop={soltar}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
    >
      <Upload size={30} />
      <strong>{t("dz.arrastra")}</strong>
      <span>{t("dz.clic")}</span>
      <small>
        {t("dz.max", { ayuda, mb: maxMb })}
      </small>
      <input
        ref={inputRef}
        type="file"
        accept={acepta}
        hidden
        onChange={(e) => {
          const f = e.target.files[0];
          e.target.value = "";
          if (f) onSelect(f);
        }}
      />
    </div>
  );
}

export default DropZone;

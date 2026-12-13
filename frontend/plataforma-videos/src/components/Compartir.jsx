import { useState } from "react";
import { Share2, Check, MessageCircle } from "lucide-react";
import { useIdioma } from "../context/IdiomaContext";
import { urlVideo } from "../utils/enlaces";

const esMovil = () =>
  typeof navigator !== "undefined" &&
  !!navigator.share &&
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

// Copia el enlace (o abre el menú de compartir del celular) y deja enviarlo por WhatsApp
function Compartir({ video }) {
  const { t } = useIdioma();
  const [copiado, setCopiado] = useState(false);

  const enlace = urlVideo(video);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(enlace);
    } catch {
      // Navegadores sin permiso de portapapeles: se copia con un campo temporal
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

  const compartir = async () => {
    if (esMovil()) {
      try {
        await navigator.share({ title: video.titulo, url: enlace });
      } catch {
        // la persona cerró el menú: no pasa nada
      }
      return;
    }
    copiar();
  };

  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${video.titulo} ${enlace}`)}`;

  return (
    <div className="compartir">
      <button type="button" className="btn-megusta" onClick={compartir}>
        {copiado ? <Check size={20} /> : <Share2 size={20} />}
        {copiado ? t("rep.enlaceCopiado") : t("rep.compartir")}
      </button>
      <a
        className="btn-megusta"
        href={whatsapp}
        target="_blank"
        rel="noopener noreferrer"
      >
        <MessageCircle size={20} />
        WhatsApp
      </a>
    </div>
  );
}

export default Compartir;

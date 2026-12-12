import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  listarComentarios,
  crearComentario,
  eliminarComentario,
  suscribirComentarios,
} from "../services/comentarioService";
import { useIdioma } from "../context/IdiomaContext";
import Traducir from "./Traducir";
import "./Comentarios.css";

const COLORES = ["#e5484d", "#f76b15", "#f5b301", "#30a46c", "#0091ff", "#8e4ec6", "#d6409f"];

const colorDe = (nombre = "") => {
  let h = 0;
  for (const c of nombre) h = (h * 31 + c.charCodeAt(0)) % COLORES.length;
  return COLORES[h];
};

const inicial = (nombre) => (nombre?.trim()[0] || "U").toUpperCase();

function hace(fecha, t, locale) {
  const seg = Math.floor((Date.now() - new Date(fecha)) / 1000);
  if (seg < 60) return t("tiempo.ahora");
  const min = Math.floor(seg / 60);
  if (min < 60) return t("tiempo.min", { n: min });
  const h = Math.floor(min / 60);
  if (h < 24) return t("tiempo.h", { n: h });
  const d = Math.floor(h / 24);
  if (d < 30) return t("tiempo.dia", { n: d });
  return new Date(fecha).toLocaleDateString(locale);
}

function Avatar({ nombre }) {
  return (
    <div className="avatar" style={{ backgroundColor: colorDe(nombre) }}>
      {inicial(nombre)}
    </div>
  );
}

function Comentarios({ videoId }) {
  const { sesion, perfil, esAdmin } = useAuth();
  const { t, locale } = useIdioma();
  const [comentarios, setComentarios] = useState([]);
  const [texto, setTexto] = useState("");
  const [enfocado, setEnfocado] = useState(false);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const cargar = useCallback(async () => {
    const { data } = await listarComentarios(videoId);
    setComentarios(data || []);
  }, [videoId]);

  useEffect(() => {
    cargar();
    return suscribirComentarios(videoId, cargar);
  }, [videoId, cargar]);

  const enviar = async (e) => {
    e?.preventDefault();
    const contenido = texto.trim();
    if (!contenido || enviando) return;

    setError("");
    setEnviando(true);
    const { error } = await crearComentario({
      videoId,
      usuarioId: sesion.user.id,
      contenido,
    });
    setEnviando(false);

    if (error) return setError(error.message);
    setTexto("");
    setEnfocado(false);
    cargar();
  };

  const cancelar = () => {
    setTexto("");
    setEnfocado(false);
  };

  const borrar = async (id) => {
    if (!window.confirm(t("com.confirmarBorrar"))) return;
    const { error } = await eliminarComentario(id);
    if (error) return setError(error.message);
    cargar();
  };

  const total = comentarios.length;
  const mostrarAcciones = enfocado || texto.length > 0;

  return (
    <section className="comentarios">
      <h3 className="comentarios-titulo">
        {t("com.titulo", { n: total })}
      </h3>

      {sesion ? (
        <form className="comentario-form" onSubmit={enviar}>
          <Avatar nombre={perfil?.nombre} />
          <div className="comentario-campo">
            <textarea
              placeholder={t("com.placeholder")}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onFocus={() => setEnfocado(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) enviar(e);
              }}
              maxLength={1000}
              rows={mostrarAcciones ? 3 : 1}
            />
            {mostrarAcciones && (
              <div className="comentario-acciones">
                <span className="comentario-contador">{texto.length}/1000</span>
                <button type="button" className="btn-cancelar" onClick={cancelar}>
                  {t("com.cancelar")}
                </button>
                <button
                  type="submit"
                  className="btn-comentar"
                  disabled={enviando || !texto.trim()}
                >
                  {enviando ? t("com.enviando") : t("com.comentar")}
                </button>
              </div>
            )}
          </div>
        </form>
      ) : (
        <p className="comentarios-aviso">
          <Link to="/login">{t("com.login")}</Link>
          {t("com.paraComentar")}
        </p>
      )}

      {error && <p className="comentarios-error">{error}</p>}

      <div className="comentarios-lista">
        {comentarios.map((c) => (
          <article key={c.id} className="comentario">
            <Avatar nombre={c.autor_nombre} />
            <div className="comentario-cuerpo">
              <div className="comentario-cabecera">
                <strong>{c.autor_nombre || t("com.usuario")}</strong>
                <span title={new Date(c.fecha).toLocaleString(locale)}>
                  {hace(c.fecha, t, locale)}
                </span>
              </div>
              <p>
                <Traducir texto={c.contenido} />
              </p>
            </div>
            {(c.usuario_id === perfil?.id || esAdmin) && (
              <button
                className="comentario-borrar"
                onClick={() => borrar(c.id)}
                title={t("com.eliminar")}
              >
                <Trash2 size={16} />
              </button>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

export default Comentarios;
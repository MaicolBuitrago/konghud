// "Mi clip ÉPICO #1" -> "mi-clip-epico-1"
export const slug = (texto = "") =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");

// /video/12-mi-clip-epico  (el número es lo que identifica el video; el resto es solo para que se vea bien)
export const rutaVideo = (video) => {
  const s = slug(video.titulo);
  return s ? `/video/${video.id}-${s}` : `/video/${video.id}`;
};

export const urlVideo = (video) => `${window.location.origin}${rutaVideo(video)}`;

// "12-mi-clip-epico" -> 12   ("12" también sirve, así los enlaces viejos siguen funcionando)
export const idDeParametro = (parametro = "") => parseInt(parametro, 10);

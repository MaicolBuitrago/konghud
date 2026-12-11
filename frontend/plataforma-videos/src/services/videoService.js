import { supabase } from "../config/supabase";

const BUCKET = "videos";

// Si se indica la sección, solo devuelve las categorías de esa sección
export function listarCategorias(seccion) {
  let q = supabase.from("categorias").select("*").order("id");
  if (seccion) q = q.eq("seccion", seccion);
  return q;
}

// Filtros opcionales: { seccion, categoria } (categoria = slug)
export function listarVideos({ seccion, categoria } = {}) {
  const relacion = categoria ? "categorias!inner(nombre, slug)" : "categorias(nombre, slug)";
  let q = supabase
    .from("videos")
    .select(`*, ${relacion}`)
    .order("fecha_publicacion", { ascending: false });

  if (seccion) q = q.eq("seccion", seccion);
  if (categoria) q = q.eq("categorias.slug", categoria);
  return q;
}

// "Minecraft, EDITS , fail" -> ["minecraft", "edits", "fail"] (sin repetidos, máx. 10)
export const parsearPalabras = (texto = "") =>
  [...new Set(texto.split(",").map((p) => p.trim().toLowerCase()).filter(Boolean))].slice(0, 10);

// Busca en título, descripción, palabras clave, categoría y sección. seccion es opcional.
export function buscarVideos({ q, seccion } = {}) {
  let query = supabase
    .rpc("buscar_videos", { p_q: q || "" })
    .select("*, categorias(nombre, slug)")
    .order("fecha_publicacion", { ascending: false });
  if (seccion) query = query.eq("seccion", seccion);
  return query;
}

// Edita los datos de una publicación (la sección y el archivo no se cambian)
export const actualizarVideo = (id, { titulo, descripcion, categoriaId, palabrasClave }) =>
  supabase
    .from("videos")
    .update({
      titulo,
      descripcion,
      categoria_id: categoriaId || null,
      palabras_clave: palabrasClave,
    })
    .eq("id", id);

export const actualizarPalabrasClave = (id, palabras) =>
  supabase.from("videos").update({ palabras_clave: palabras }).eq("id", id);

export const obtenerVideo = (id) =>
  supabase
    .from("videos")
    .select("*, categorias(nombre, slug)")
    .eq("id", id)
    .single();

export const incrementarVisitas = (videoId) =>
  supabase.rpc("incrementar_visitas", { p_video_id: videoId });

export async function subirVideo({
  archivo,
  titulo,
  descripcion,
  categoriaId,
  seccion,
  palabrasClave = [],
  usuarioId,
}) {
  const nombreSeguro = archivo.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const ruta = `${Date.now()}-${nombreSeguro}`;
  const tipo = archivo.type.startsWith("image/") ? "imagen" : "video";

  const { error: errorSubida } = await supabase.storage
    .from(BUCKET)
    .upload(ruta, archivo, { contentType: archivo.type });
  if (errorSubida) return { error: errorSubida };

  const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(ruta);

  const { error: errorBD } = await supabase.from("videos").insert({
    titulo,
    descripcion,
    categoria_id: categoriaId || null,
    seccion,
    tipo,
    palabras_clave: palabrasClave,
    url_video: pub.publicUrl,
    ruta_archivo: ruta,
    usuario_id: usuarioId,
  });

  // Si falla el registro, borramos el archivo para no dejar basura
  if (errorBD) {
    await supabase.storage.from(BUCKET).remove([ruta]);
    return { error: errorBD };
  }
  return { error: null };
}

export async function eliminarVideo(video) {
  const { error: errorBD } = await supabase
    .from("videos")
    .delete()
    .eq("id", video.id);
  if (errorBD) return { error: errorBD };

  await supabase.storage.from(BUCKET).remove([video.ruta_archivo]);
  return { error: null };
}

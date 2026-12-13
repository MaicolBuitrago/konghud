import { supabase } from "../config/supabase";

const BUCKET = "videos";

// Si se indica la sección, solo devuelve las categorías de esa sección
export function listarCategorias(seccion) {
  let q = supabase.from("categorias").select("*").order("id");
  if (seccion) q = q.eq("seccion", seccion);
  return q;
}

export const VIDEOS_POR_PAGINA = 12; // 12 se acomoda bien en 1, 2 y 3 columnas

// Filtros opcionales: { seccion, categoria (slug), usuarioId, desde }
// Si pasas "desde", devuelve solo una tanda de VIDEOS_POR_PAGINA a partir de esa posición.
export function listarVideos({ seccion, categoria, usuarioId, desde } = {}) {
  const relacion = categoria ? "categorias!inner(nombre, slug)" : "categorias(nombre, slug)";
  let q = supabase
    .from("videos")
    .select(`*, ${relacion}`)
    .order("fecha_publicacion", { ascending: false })
    .order("id", { ascending: false }); // desempate: así no se repiten ni se saltan videos entre tandas

  if (seccion) q = q.eq("seccion", seccion);
  if (categoria) q = q.eq("categorias.slug", categoria);
  if (usuarioId) q = q.eq("usuario_id", usuarioId); // solo los videos de ese usuario
  if (desde !== undefined) q = q.range(desde, desde + VIDEOS_POR_PAGINA - 1);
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

// Otros de la misma sección: primero los de la misma categoría y, si faltan, se completa con el resto
export async function listarRelacionados(video, limite = 6) {
  const columnas = "*, categorias(nombre, slug)";
  let lista = [];

  if (video.categoria_id) {
    const { data } = await supabase
      .from("videos")
      .select(columnas)
      .eq("seccion", video.seccion)
      .eq("categoria_id", video.categoria_id)
      .neq("id", video.id)
      .order("fecha_publicacion", { ascending: false })
      .limit(limite);
    lista = data || [];
  }

  if (lista.length < limite) {
    const { data } = await supabase
      .from("videos")
      .select(columnas)
      .eq("seccion", video.seccion)
      .neq("id", video.id)
      .order("fecha_publicacion", { ascending: false })
      .limit(limite * 2);
    const ya = new Set(lista.map((v) => v.id));
    const extra = (data || []).filter((v) => !ya.has(v.id));
    lista = [...lista, ...extra].slice(0, limite);
  }

  return lista;
}

export const incrementarVisitas = (videoId) =>
  supabase.rpc("incrementar_visitas", { p_video_id: videoId });

// Toma un fotograma de un video y lo devuelve como imagen JPG (o null si no se puede).
// origen: un File (recién elegido) o la URL pública de un video ya subido.
function capturarFotograma(origen) {
  return new Promise((resolve) => {
    const esArchivo = typeof origen !== "string";
    const url = esArchivo ? URL.createObjectURL(origen) : origen;
    const video = document.createElement("video");
    let terminado = false;
    let limite;

    const fin = (blob) => {
      if (terminado) return;
      terminado = true;
      clearTimeout(limite);
      if (esArchivo) URL.revokeObjectURL(url);
      video.removeAttribute("src");
      video.load();
      resolve(blob);
    };

    limite = setTimeout(() => fin(null), esArchivo ? 10000 : 20000);
    if (!esArchivo) video.crossOrigin = "anonymous"; // sin esto el navegador no deja leer el fotograma
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.onerror = () => fin(null);
    video.onloadedmetadata = () => {
      video.currentTime = Math.min(1, (video.duration || 2) / 2);
    };
    video.onseeked = () => {
      try {
        if (!video.videoWidth) return fin(null);
        const ancho = Math.min(640, video.videoWidth);
        const alto = Math.round((ancho * video.videoHeight) / video.videoWidth);
        const canvas = document.createElement("canvas");
        canvas.width = ancho;
        canvas.height = alto;
        canvas.getContext("2d").drawImage(video, 0, 0, ancho, alto);
        canvas.toBlob((b) => fin(b), "image/jpeg", 0.8);
      } catch {
        fin(null);
      }
    };
    video.src = url;
  });
}

// Genera y guarda la miniatura de un video que ya estaba publicado sin ella
export async function generarMiniatura(video) {
  const blob = await capturarFotograma(video.url_video);
  if (!blob) return { error: { message: "No se pudo leer el video" } };

  const rutaMini = `miniaturas/${video.ruta_archivo}.jpg`;
  const { error: errorSubida } = await supabase.storage
    .from(BUCKET)
    .upload(rutaMini, blob, { contentType: "image/jpeg" });
  // Si quedó una de un intento anterior, simplemente se vuelve a usar
  if (errorSubida && !/already exists|duplicate/i.test(errorSubida.message)) {
    return { error: errorSubida };
  }

  const url = supabase.storage.from(BUCKET).getPublicUrl(rutaMini).data.publicUrl;
  const { data, error } = await supabase
    .from("videos")
    .update({ miniatura: url })
    .eq("id", video.id)
    .select("id");
  if (error) return { error };
  if (!data?.length) return { error: { message: "Sin permiso para actualizar este video" } };
  return { error: null };
}

// Reduce la imagen elegida (máx. 1280 px de ancho) y la pasa a JPG para que pese poco
async function prepararMiniatura(archivo) {
  const url = URL.createObjectURL(archivo);
  try {
    const img = await new Promise((ok, mal) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = mal;
      i.src = url;
    });
    const ancho = Math.min(1280, img.naturalWidth);
    const alto = Math.round((ancho * img.naturalHeight) / img.naturalWidth);
    const canvas = document.createElement("canvas");
    canvas.width = ancho;
    canvas.height = alto;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; // los PNG con fondo transparente quedan sobre blanco
    ctx.fillRect(0, 0, ancho, alto);
    ctx.drawImage(img, 0, 0, ancho, alto);
    return await new Promise((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Nombre nuevo cada vez: así se puede cambiar la miniatura sin tener que sobrescribir archivos
const rutaMiniaturaUnica = () =>
  `miniaturas/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;

// Ruta dentro del bucket a partir de la URL pública
const rutaDeUrl = (url) => {
  const marca = `/${BUCKET}/`;
  const i = url ? url.indexOf(marca) : -1;
  return i >= 0 ? decodeURIComponent(url.slice(i + marca.length).split("?")[0]) : null;
};

// Cambia la miniatura de una publicación por una imagen elegida por la persona
export async function actualizarMiniatura(video, archivo) {
  let blob = null;
  try {
    blob = await prepararMiniatura(archivo);
  } catch {
    // no se pudo leer la imagen
  }
  if (!blob) return { error: { message: "No se pudo leer la imagen" } };

  const rutaNueva = rutaMiniaturaUnica();
  const { error: errorSubida } = await supabase.storage
    .from(BUCKET)
    .upload(rutaNueva, blob, { contentType: "image/jpeg" });
  if (errorSubida) return { error: errorSubida };

  const url = supabase.storage.from(BUCKET).getPublicUrl(rutaNueva).data.publicUrl;
  const { data, error } = await supabase
    .from("videos")
    .update({ miniatura: url })
    .eq("id", video.id)
    .select("id");

  if (error || !data?.length) {
    await supabase.storage.from(BUCKET).remove([rutaNueva]);
    return { error: error || { message: "Sin permiso para actualizar este video" } };
  }

  // La anterior ya no se usa
  const vieja = rutaDeUrl(video.miniatura);
  if (vieja) await supabase.storage.from(BUCKET).remove([vieja]);
  return { error: null, url };
}

// Quita la miniatura de una publicación: la deja vacía y borra el archivo del almacenamiento
export async function quitarMiniatura(video) {
  const { data, error } = await supabase
    .from("videos")
    .update({ miniatura: null })
    .eq("id", video.id)
    .select("id");
  if (error) return { error };
  if (!data?.length) return { error: { message: "Sin permiso para actualizar este video" } };

  const vieja = rutaDeUrl(video.miniatura);
  if (vieja) await supabase.storage.from(BUCKET).remove([vieja]);
  return { error: null };
}

// Sube con porcentaje de avance (supabase-js no lo ofrece, por eso se usa XMLHttpRequest)
async function subirConProgreso(ruta, archivo, onProgreso) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token || import.meta.env.VITE_SUPABASE_ANON_KEY;

  return new Promise((resolve) => {
    const form = new FormData();
    form.append("cacheControl", "3600");
    form.append("", archivo);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/${BUCKET}/${ruta}`);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("apikey", import.meta.env.VITE_SUPABASE_ANON_KEY);
    xhr.setRequestHeader("x-upsert", "false");

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgreso?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve({ error: null });
      let mensaje = `Error ${xhr.status}`;
      try {
        mensaje = JSON.parse(xhr.responseText).message || mensaje;
      } catch {
        // la respuesta no era JSON
      }
      resolve({ error: { message: mensaje } });
    };
    xhr.onerror = () => resolve({ error: { message: "Error de red al subir el archivo" } });
    xhr.send(form);
  });
}

export async function subirVideo({
  archivo,
  titulo,
  descripcion,
  categoriaId,
  seccion,
  palabrasClave = [],
  usuarioId,
  onProgreso,
  miniaturaArchivo,
}) {
  const nombreSeguro = archivo.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const ruta = `${Date.now()}-${nombreSeguro}`;
  const tipo = archivo.type.startsWith("image/") ? "imagen" : "video";

  const { error: errorSubida } = await subirConProgreso(ruta, archivo, onProgreso);
  if (errorSubida) return { error: errorSubida };

  const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(ruta);

  // Miniatura (solo videos): la que eligió la persona o, si no, un fotograma del video.
  // Si algo falla, se publica igual sin ella
  let miniatura = null;
  let rutaMini = null;
  if (tipo === "video") {
    let blob = null;
    let destino = null;

    if (miniaturaArchivo) {
      try {
        blob = await prepararMiniatura(miniaturaArchivo);
        destino = rutaMiniaturaUnica();
      } catch {
        blob = null;
      }
    }
    if (!blob) {
      blob = await capturarFotograma(archivo);
      destino = `miniaturas/${ruta}.jpg`;
    }

    if (blob) {
      const { error: errorMini } = await supabase.storage
        .from(BUCKET)
        .upload(destino, blob, { contentType: "image/jpeg" });
      if (!errorMini) {
        rutaMini = destino;
        miniatura = supabase.storage.from(BUCKET).getPublicUrl(destino).data.publicUrl;
      }
    }
  }

  const { error: errorBD } = await supabase.from("videos").insert({
    titulo,
    descripcion,
    categoria_id: categoriaId || null,
    seccion,
    tipo,
    palabras_clave: palabrasClave,
    url_video: pub.publicUrl,
    ruta_archivo: ruta,
    miniatura,
    usuario_id: usuarioId,
  });

  // Si falla el registro, borramos el archivo para no dejar basura
  if (errorBD) {
    await supabase.storage.from(BUCKET).remove(rutaMini ? [ruta, rutaMini] : [ruta]);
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

  const archivos = [video.ruta_archivo];
  const rutaMiniEliminar = rutaDeUrl(video.miniatura);
  if (rutaMiniEliminar) archivos.push(rutaMiniEliminar);
  await supabase.storage.from(BUCKET).remove(archivos);
  return { error: null };
}
// Devuelve la app (index.html) con el título, la descripción y la imagen del video en el <head>.
// Así WhatsApp, Telegram, Facebook, X, etc. muestran una vista previa bonita al pegar el enlace.
// La persona que abre el enlace recibe exactamente la misma app de siempre.

const escapar = (t = "") =>
  String(t)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const slug = (texto = "") =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");

export default async function handler(req, res) {
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const origen = `https://${host}`;
  const id = parseInt(String(req.query.id || ""), 10);

  res.setHeader("Content-Type", "text/html; charset=utf-8");

  // 1) La app compilada, tal como la sirve Vercel
  let html;
  try {
    html = await (await fetch(`${origen}/index.html`)).text();
  } catch {
    res.statusCode = 500;
    return res.end("No se pudo cargar la aplicación.");
  }

  // 2) Los datos del video (la tabla es de lectura pública, basta la clave anónima)
  let video = null;
  const base = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const clave = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

  if (!Number.isNaN(id) && base && clave) {
    try {
      const r = await fetch(
        `${base}/rest/v1/videos?id=eq.${id}&select=id,titulo,descripcion,tipo,url_video,miniatura`,
        { headers: { apikey: clave, Authorization: `Bearer ${clave}` } }
      );
      const filas = await r.json();
      if (Array.isArray(filas)) video = filas[0] || null;
    } catch {
      // si falla, se entrega la app sin vista previa
    }
  }

  if (video) {
    const titulo = escapar(`${video.titulo} | KongHud`);
    const descripcion = escapar(
      (video.descripcion || "Mira este contenido en KongHud").replace(/\s+/g, " ").slice(0, 160)
    );
    const imagen = escapar(
      video.tipo === "imagen" ? video.url_video : video.miniatura || `${origen}/logo_konghud.png`
    );
    const s = slug(video.titulo);
    const url = escapar(`${origen}/video/${video.id}${s ? `-${s}` : ""}`);

    const etiquetas = [
      `<meta name="description" content="${descripcion}" />`,
      `<link rel="canonical" href="${url}" />`,
      `<meta property="og:site_name" content="KongHud" />`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:title" content="${titulo}" />`,
      `<meta property="og:description" content="${descripcion}" />`,
      `<meta property="og:image" content="${imagen}" />`,
      `<meta property="og:url" content="${url}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<meta name="twitter:title" content="${titulo}" />`,
      `<meta name="twitter:description" content="${descripcion}" />`,
      `<meta name="twitter:image" content="${imagen}" />`,
    ].join("\n    ");

    html = html
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${titulo}</title>`)
      .replace(/<meta\s+name="description"[^>]*>/i, "")
      .replace("</head>", `    ${etiquetas}\n  </head>`);

    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=86400");
  } else {
    res.setHeader("Cache-Control", "public, s-maxage=60");
  }

  res.statusCode = 200;
  res.end(html);
}

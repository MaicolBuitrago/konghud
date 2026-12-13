// Función de Vercel: si quien pide /video/12-titulo es un bot de redes (WhatsApp, Telegram, Facebook...),
// devuelve un HTML con las etiquetas Open Graph (miniatura, título, descripción).
// Las personas normales reciben la app de siempre (index.html).

const escapar = (t = "") =>
  String(t)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

export default async function handler(req, res) {
  const { id: parametro = "" } = req.query;
  const id = parseInt(parametro, 10);

  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const origen = `https://${host}`;

  // Trae el index.html de la app (SPA) para usarlo como respaldo
  const respaldo = async () => {
    const r = await fetch(`${origen}/index.html`);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.status(200).send(await r.text());
  };

  if (Number.isNaN(id)) return respaldo();

  try {
    const url = process.env.VITE_SUPABASE_URL;
    const key = process.env.VITE_SUPABASE_ANON_KEY;

    const r = await fetch(
      `${url}/rest/v1/videos?id=eq.${id}&select=id,titulo,descripcion,miniatura,url_video,tipo`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` } }
    );
    const [video] = await r.json();
    if (!video) return respaldo();

    const titulo = escapar(`${video.titulo} | KongHud`);
    const descripcion = escapar((video.descripcion || "Mira esto en KongHud").slice(0, 200));
    // Si el video no tiene miniatura, usa /og-default.jpg (ponla en la carpeta public/)
    const imagen = escapar(
      video.miniatura || (video.tipo === "imagen" ? video.url_video : `${origen}/og-default.jpg`)
    );
    const enlace = escapar(`${origen}/video/${parametro}`);

    const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>${titulo}</title>
  <meta name="description" content="${descripcion}" />
  <meta property="og:site_name" content="KongHub" />
  <meta property="og:type" content="${video.tipo === "imagen" ? "article" : "video.other"}" />
  <meta property="og:title" content="${titulo}" />
  <meta property="og:description" content="${descripcion}" />
  <meta property="og:url" content="${enlace}" />
  <meta property="og:image" content="${imagen}" />
  <meta property="og:image:secure_url" content="${imagen}" />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:alt" content="${titulo}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${titulo}" />
  <meta name="twitter:description" content="${descripcion}" />
  <meta name="twitter:image" content="${imagen}" />
</head>
<body>
  <script>location.replace(${JSON.stringify(`${origen}/video/${parametro}`)});</script>
</body>
</html>`;

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
    res.status(200).send(html);
  } catch {
    return respaldo();
  }
}
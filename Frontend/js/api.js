// Única capa de comunicación con la API (mismo origen: /api)
export async function api(path, { method = 'GET', body } = {}) {
  const r = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const t = await r.text();
  let d = null;
  try { d = t ? JSON.parse(t) : null; } catch { d = t; }
  if (!r.ok) throw new Error((d && (d.mensaje || d.title)) || (typeof d === 'string' && d) || 'Error HTTP ' + r.status);
  return d;
}

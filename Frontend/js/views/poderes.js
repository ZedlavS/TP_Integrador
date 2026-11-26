import { api } from '../api.js';
import { h, table } from '../ui.js';
export async function render(m) {
  const [ps, hs] = await Promise.all([api('/Poder'), api('/Heroe')]);
  const all = new Map();
  ps.forEach(p => all.set(p.nombre, { tipo: p.tipo, hs: [] }));
  hs.forEach(x => (x.poderes || []).forEach(p => { const e = all.get(p.nombre) || { tipo: p.tipo, hs: [] }; e.hs.push(x.nombre); all.set(p.nombre, e); }));
  m.replaceChildren(h('h1', { tabindex: -1 }, 'Poderes'),
    h('p', { class: 'note' }, 'El endpoint de poderes todavía no guarda datos (devuelve una lista vacía y no persiste altas), por eso no hay formulario de alta. Pendiente de backend.'),
    table('Poderes', ['Poder', 'Tipo', 'Héroes que lo tienen'], [...all].map(([n, e]) => [n, e.tipo, e.hs.join(', ') || '-'])));
}

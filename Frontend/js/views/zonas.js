import { api } from '../api.js';
import { h, table } from '../ui.js';
export async function render(m) {
  const es = await api('/Equipo'), z = new Map();
  es.forEach(e => (e.zonas || []).forEach(x => z.set(x.nombre, [...(z.get(x.nombre) || []), e.nombre])));
  m.replaceChildren(h('h1', { tabindex: -1 }, 'Zonas'),
    h('p', { class: 'note' }, 'El backend aún no tiene endpoint de zonas: solo se muestran las zonas asociadas a equipos existentes. Alta y edición: pendiente.'),
    table('Zonas cubiertas por equipos', ['Zona', 'Equipos'], [...z].map(([n, e]) => [n, e.join(', ')])));
}

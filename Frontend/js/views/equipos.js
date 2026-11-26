import { api } from '../api.js';
import { h, st, badge, table, field, opts, checks, picked, say } from '../ui.js';
export async function render(m) {
  const [es, hs] = await Promise.all([api('/Equipo'), api('/Heroe')]);
  const cap = await Promise.all(es.map(e => api(`/Equipo/${e.id}/capacidad`).then(r => r.capacidad).catch(() => '-')));
  const libres = hs.filter(x => st('h', x.estado) === 'Disponible');
  const crear = h('form', { onsubmit: async e => {
    e.preventDefault();
    const ids = picked(e.target, 'hero');
    if (ids.length < 2 || ids.length > 5) return say('Un equipo necesita entre 2 y 5 héroes.', true);
    try { await api('/Equipo', { method: 'POST', body: { nombre: enombre.value, heroes: hs.filter(x => ids.includes(x.id)) } }); say('Equipo creado.'); render(m); }
    catch (x) { say(x.message, true); }
  } }, field('enombre', 'Nombre del equipo', h('input', { id: 'enombre', required: true })),
    checks('Héroes disponibles (2 a 5)', 'hero', libres.map(x => [x.id, x.nombre])), h('button', { type: 'submit' }, 'Crear equipo'));
  const sumar = h('form', { onsubmit: async e => {
    e.preventDefault();
    try { await api(`/Equipo/${seq.value}/agregar-heroe/${sh.value}`, { method: 'POST' }); say('Héroe agregado al equipo.'); render(m); }
    catch (x) { say(x.message, true); }
  } }, field('seq', 'Equipo', h('select', { id: 'seq', required: true }, opts(es.map(x => [x.id, x.nombre]), 'Elegir equipo'))),
    field('sh', 'Héroe', h('select', { id: 'sh', required: true }, opts(libres.map(x => [x.id, x.nombre]), 'Elegir héroe'))), h('button', { type: 'submit' }, 'Agregar al equipo'));
  m.replaceChildren(h('h1', { tabindex: -1 }, 'Equipos'),
    h('section', { class: 'panel', 'aria-label': 'Crear equipo' }, crear), h('section', { class: 'panel', 'aria-label': 'Agregar héroe a un equipo' }, sumar),
    table('Equipos', ['ID', 'Equipo', 'Estado', 'Capacidad', 'Integrantes'],
      es.map((x, i) => [x.id, x.nombre, badge(st('e', x.estadoActual)), cap[i], x.heroes.map(y => y.nombre).join(', ')])));
}

import { api } from '../api.js';
import { h, st, badge, table } from '../ui.js';
export async function render(m) {
  const [hs, es, is] = await Promise.all([api('/Heroe'), api('/Equipo'), api('/Incidente')]);
  const n = (l, f) => l.filter(f).length;
  const activos = is.filter(i => st('i', i.estadoActual) !== 'Hecho');
  const emerg = n(activos, i => i.nivelDificultad >= 8);
  const card = (t, v, extra = '', cls = '') => h('li', { class: 'stat ' + cls }, h('b', {}, v), t, extra);
  m.replaceChildren(h('h1', { tabindex: -1 }, 'Dashboard'),
    h('ul', { class: 'stats', 'aria-label': 'Resumen de operaciones' },
      card('Héroes disponibles', `${n(hs, x => st('h', x.estado) === 'Disponible')} de ${hs.length}`),
      card('Equipos disponibles', `${n(es, x => st('e', x.estadoActual) === 'Disponible')} de ${es.length}`),
      card('Incidentes en curso', n(is, i => st('i', i.estadoActual) === 'EnCurso')),
      card('Incidentes pendientes', n(is, i => st('i', i.estadoActual) === 'NoHecho')),
      card('Emergencias generales activas', emerg, emerg ? h('span', {}, ' (requieren 2 equipos)') : '', emerg ? 'alert' : ''),
      card('Incidentes resueltos', n(is, i => st('i', i.estadoActual) === 'Hecho'))),
    h('h2', {}, 'Incidentes activos'),
    table('Incidentes pendientes o en curso', ['ID', 'Descripción', 'Prioridad', 'Dificultad', 'Estado'],
      activos.sort((a, b) => b.nivelPrioridad - a.nivelPrioridad).map(i =>
        [i.id, i.descripcion, i.nivelPrioridad, i.nivelDificultad + (i.nivelDificultad >= 8 ? ' (emergencia general)' : ''), badge(st('i', i.estadoActual))])));
}

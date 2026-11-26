import { api } from '../api.js';
import { h, st, badge, table, field, opts, checks, picked, say } from '../ui.js';
export async function render(m) {
  const [is, es] = await Promise.all([api('/Incidente'), api('/Equipo')]);
  const run = async (fn, ok) => { try { await fn(); say(ok); render(m); } catch (x) { say(x.message, true); } };
  const num = (id, l, x = {}) => field(id, l, h('input', { id, type: 'number', required: true, ...x }));
  const txt = (id, l) => field(id, l, h('input', { id, required: true }));
  const alta = h('form', { onsubmit: e => { e.preventDefault(); run(() => api('/Incidente', { method: 'POST', body: {
    descripcion: idesc.value, contactoNombre: icn.value, contactoNumero: +icnum.value, ubicacion: +iub.value,
    nivelPrioridad: +ipr.value, tipo: itipo.value, nivelDificultad: +idif.value, tipoPoder: ipod.value } }), 'Incidente registrado.'); } },
    txt('idesc', 'Descripción'), txt('itipo', 'Tipo'), txt('icn', 'Nombre de contacto'), num('icnum', 'Número de contacto', { max: 2147483647 }),
    num('iub', 'Ubicación (valor numérico)', { step: 'any' }), num('ipr', 'Prioridad', { min: 1 }), num('idif', 'Dificultad (8 o más: emergencia general)', { min: 1 }),
    field('ipod', 'Poder requerido (opcional)', h('input', { id: 'ipod' })), h('button', { type: 'submit' }, 'Registrar incidente'));
  const abiertos = is.filter(i => st('i', i.estadoActual) !== 'Hecho');
  const libres = es.filter(x => st('e', x.estadoActual) === 'Disponible');
  const resolver = h('form', { onsubmit: e => { e.preventDefault(); const ids = picked(e.target, 'eq');
    if (!ids.length) return say('Elegí al menos un equipo.', true);
    run(() => api(`/Incidente/${rinc.value}/resolver`, { method: 'POST', body: ids }), 'Incidente asignado y resuelto.'); } },
    field('rinc', 'Incidente a despachar', h('select', { id: 'rinc', required: true }, opts(abiertos.map(i => [i.id, `#${i.id} ${i.descripcion}`]), 'Elegir incidente'))),
    checks('Equipos disponibles (una emergencia general requiere 2)', 'eq', libres.map(x => [x.id, x.nombre])), h('button', { type: 'submit' }, 'Despachar y resolver'));
  m.replaceChildren(h('h1', { tabindex: -1 }, 'Incidentes'),
    h('section', { class: 'panel', 'aria-label': 'Registrar incidente' }, alta), h('section', { class: 'panel', 'aria-label': 'Despacho' }, resolver),
    table('Incidentes', ['ID', 'Descripción', 'Tipo', 'Prioridad', 'Dificultad', 'Poder', 'Estado', 'Acciones'],
      is.map(i => { const s = st('i', i.estadoActual); return [i.id, i.descripcion, i.tipo, i.nivelPrioridad, i.nivelDificultad + (i.nivelDificultad >= 8 ? ' (emergencia general)' : ''), i.tipoPoder || '-', badge(s),
        s === 'NoHecho' ? h('button', { class: 'sec', onclick: () => run(() => api(`/Incidente/${i.id}/iniciar`, { method: 'PATCH' }), 'Incidente iniciado.'), 'aria-label': 'Iniciar incidente ' + i.id }, 'Iniciar')
        : s === 'EnCurso' ? h('button', { class: 'sec', onclick: () => run(() => api(`/Incidente/${i.id}/finalizar`, { method: 'PATCH' }), 'Incidente finalizado.'), 'aria-label': 'Finalizar incidente ' + i.id }, 'Finalizar') : '']; })));
}

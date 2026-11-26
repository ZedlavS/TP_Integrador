import { api } from '../api.js';
import { h, st, badge, table, field, say } from '../ui.js';
export async function render(m) {
  const hs = await api('/Heroe');
  const inp = (id, t = 'text', x = {}) => h('input', { id, type: t, required: true, ...x });
  const f = h('form', { onsubmit: async e => {
    e.preventDefault();
    try {
      await api('/Heroe', { method: 'POST', body: { nombre: nombre.value, identidadSecreta: ident.value, nivelPoder: +nivel.value, estado: 'Disponible' } });
      say('Héroe registrado.'); render(m);
    } catch (x) { say(x.message, true); }
  } },
    field('nombre', 'Nombre de héroe', inp('nombre')), field('ident', 'Identidad secreta', inp('ident')),
    field('nivel', 'Nivel de poder (1 a 10)', inp('nivel', 'number', { min: 1, max: 10 })), h('button', { type: 'submit' }, 'Registrar héroe'));
  const rec = async id => { try { await api(`/Heroe/${id}/recuperar`, { method: 'POST' }); say('Recuperación solicitada.'); render(m); } catch (x) { say(x.message, true); } };
  m.replaceChildren(h('h1', { tabindex: -1 }, 'Héroes'), h('section', { class: 'panel', 'aria-label': 'Registrar héroe' }, f),
    table('Héroes registrados', ['ID', 'Héroe', 'Identidad secreta', 'Estrellas', 'Éxitos / incidentes', 'Estado', 'Acciones'],
      hs.map(x => { const s = st('h', x.estado); return [x.id, x.nombre, x.identidadSecreta, x.estrellas + ' de 10', `${x.cantidadExitos} / ${x.cantidadIncidentes}`, badge(s),
        s === 'Inactivo' ? h('button', { class: 'sec', onclick: () => rec(x.id), 'aria-label': 'Recuperar a ' + x.nombre }, 'Recuperar') : '']; })));
}

export const h = (tag, a = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const c of kids.flat()) e.append(c instanceof Node ? c : document.createTextNode(c ?? ''));
  return e;
};
export function say(msg, err = false) {
  const s = document.getElementById('status');
  s.className = err ? 'err' : '';
  s.textContent = (err ? 'Error: ' : '') + msg;
  clearTimeout(say.t); say.t = setTimeout(() => (s.textContent = ''), 9000);
}
// El backend serializa enums como texto; se aceptan también números por seguridad.
const MAP = { h: ['Disponible', 'EnMision', 'Inactivo', 'Herido'], e: ['Disponible', 'EnMision', 'EnDescanso'], i: ['NoHecho', 'EnCurso', 'Hecho'] };
export const st = (k, v) => (typeof v === 'number' ? MAP[k][v] : v);
const LBL = { EnMision: 'En misión', NoHecho: 'Pendiente', EnCurso: 'En curso', Hecho: 'Resuelto', EnDescanso: 'En descanso' };
const SYM = { Disponible: '●', EnMision: '▲', Inactivo: '○', Herido: '✚', EnDescanso: '○', NoHecho: '■', EnCurso: '▲', Hecho: '✔' };
export const badge = s => h('span', { class: 'badge b-' + s }, SYM[s] || '•', ' ', LBL[s] || s);
export const table = (caption, heads, rows) =>
  h('div', { class: 'wrap' }, h('table', {}, h('caption', {}, caption),
    h('thead', {}, h('tr', {}, heads.map(x => h('th', { scope: 'col' }, x)))),
    h('tbody', {}, rows.length ? rows.map(r => h('tr', {}, r.map(c => h('td', {}, c))))
      : h('tr', {}, h('td', { colspan: heads.length }, 'Sin registros todavía.')))));
export const field = (id, label, input) => h('div', {}, h('label', { for: id }, label), input);
export const opts = (items, ph) => [h('option', { value: '' }, ph), ...items.map(([v, t]) => h('option', { value: v }, t))];
export const checks = (legend, name, items) =>
  h('fieldset', {}, h('legend', {}, legend), items.length ? items.map(([v, t]) =>
    h('label', {}, h('input', { type: 'checkbox', name, value: v }), t)) : h('span', { class: 'note' }, 'No hay opciones disponibles.'));
export const picked = (form, name) => [...form.querySelectorAll(`input[name=${name}]:checked`)].map(i => +i.value);

import { h } from './ui.js';
import * as dashboard from './views/dashboard.js';
import * as heroes from './views/heroes.js';
import * as equipos from './views/equipos.js';
import * as incidentes from './views/incidentes.js';
import * as zonas from './views/zonas.js';
import * as poderes from './views/poderes.js';
const R = { dashboard: ['Dashboard', dashboard], heroes: ['Héroes', heroes], equipos: ['Equipos', equipos], incidentes: ['Incidentes', incidentes], zonas: ['Zonas', zonas], poderes: ['Poderes', poderes] };
const menu = document.getElementById('menu'), main = document.getElementById('main');
Object.entries(R).forEach(([k, [t]]) => menu.append(h('li', {}, h('a', { href: '#' + k, 'data-k': k }, t))));
async function go() {
  const k = R[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard';
  menu.querySelectorAll('a').forEach(a => a.removeAttribute('aria-current'));
  menu.querySelector(`a[data-k=${k}]`).setAttribute('aria-current', 'page');
  document.title = R[k][0] + ' · Central de Incidentes';
  main.setAttribute('aria-busy', 'true');
  main.replaceChildren(h('p', {}, 'Cargando…'));
  try { await R[k][1].render(main); main.querySelector('h1')?.focus(); }
  catch (e) { main.replaceChildren(h('h1', { tabindex: -1 }, R[k][0]), h('p', { class: 'err', role: 'alert' }, 'No se pudo cargar desde la API: ' + e.message)); }
  main.removeAttribute('aria-busy');
}
addEventListener('hashchange', go); go();

// Puerto del perfil "http" de Properties/launchSettings.json.
// Correr la API con:  dotnet run --launch-profile http
const API_BASE_URL = "http://localhost:5075/api";

// =========================================================
// UTILIDADES
// =========================================================
const $ = (id) => document.getElementById(id);

// Escapa texto antes de meterlo en innerHTML (evita inyección de HTML).
function esc(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, (c) => (
        { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
    ));
}

let peticionesPendientes = 0;
function mostrarCarga(cargando) {
    peticionesPendientes += cargando ? 1 : -1;
    $("indicador-carga").hidden = peticionesPendientes <= 0;
}

function mostrarMensaje(texto, esError = false) {
    const msg = $("mensaje-estado");
    msg.textContent = (esError ? "[ERROR] " : "[ÉXITO] ") + texto;
    msg.className = esError ? "error" : "exito";
    msg.hidden = false;
    msg.focus();
}

function extraerError(datos, status) {
    if (datos && typeof datos === "object") {
        if (datos.mensaje) return datos.mensaje;
        if (datos.errors) return Object.values(datos.errors).flat().join(" ");
        if (datos.title) return datos.title;
    }
    if (typeof datos === "string" && datos) return datos;
    return `Error HTTP ${status}`;
}

async function fetchAPI(endpoint, opciones = {}) {
    mostrarCarga(true);
    try {
        const { headers, ...resto } = opciones;
        const respuesta = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...resto,
            headers: { "Content-Type": "application/json", ...headers }
        });

        const texto = await respuesta.text();
        let datos = null;
        if (texto) {
            try { datos = JSON.parse(texto); } catch { datos = texto; }
        }

        if (!respuesta.ok) throw new Error(extraerError(datos, respuesta.status));
        return datos;
    } catch (error) {
        const msg = error instanceof TypeError
            ? `No se pudo conectar con la API (${API_BASE_URL}). ¿Está corriendo?`
            : error.message;
        mostrarMensaje(msg, true);
        throw error;
    } finally {
        mostrarCarga(false);
    }
}

function llenarSelect(select, items, textoItem, placeholder) {
    select.innerHTML = "";
    if (placeholder) {
        const o = document.createElement("option");
        o.value = "";
        o.textContent = placeholder;
        select.appendChild(o);
    }
    items.forEach((it) => {
        const o = document.createElement("option");
        o.value = it.id;
        o.textContent = textoItem(it);
        select.appendChild(o);
    });
}

function valoresSeleccionados(select) {
    return Array.from(select.selectedOptions).map((o) => parseInt(o.value, 10)).filter((n) => !isNaN(n));
}

// Delegación de eventos para los botones de las tablas
function alClickearAccion(tbodyId, manejador) {
    $(tbodyId).addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-accion]");
        if (!btn) return;
        manejador(btn.dataset.accion, Number(btn.dataset.id));
    });
}

// =========================================================
// NAVEGACIÓN
// =========================================================
const SECCIONES = ["heroes", "equipos", "incidentes", "zonas"];

function mostrarSeccion(nombre) {
    SECCIONES.forEach((s) => {
        $(`seccion-${s}`).hidden = s !== nombre;
    });
    document.querySelectorAll("nav button[data-seccion]").forEach((b) => {
        b.classList.toggle("activo", b.dataset.seccion === nombre);
    });
}

document.querySelectorAll("nav button[data-seccion]").forEach((b) => {
    b.addEventListener("click", () => mostrarSeccion(b.dataset.seccion));
});

// =========================================================
// PODERES
// =========================================================
async function cargarPoderes() {
    try {
        const poderes = await fetchAPI("/Poder");
        llenarSelect($("heroe-poderes"), poderes, (p) => `${p.nombre} (${p.tipo})`);

        const lista = $("lista-poderes");
        lista.innerHTML = "";
        $("vacio-poderes").hidden = poderes.length > 0;
        poderes.forEach((p) => {
            const li = document.createElement("li");
            li.textContent = `${p.nombre} — tipo: ${p.tipo}`;
            lista.appendChild(li);
        });
    } catch (e) { /* el error ya se muestra en fetchAPI */ }
}

$("form-poder").addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = { nombre: $("poder-nombre").value, tipo: $("poder-tipo").value };
    try {
        await fetchAPI("/Poder", { method: "POST", body: JSON.stringify(payload) });
        mostrarMensaje("Poder creado correctamente.");
        e.target.reset();
        cargarPoderes();
    } catch (err) { }
});

// =========================================================
// ZONAS
// =========================================================
async function cargarZonas() {
    try {
        const zonas = await fetchAPI("/Central/zonas");
        llenarSelect($("equipo-zonas"), zonas, (z) => z.nombre);

        const lista = $("lista-zonas");
        lista.innerHTML = "";
        $("vacio-zonas").hidden = zonas.length > 0;
        zonas.forEach((z) => {
            const li = document.createElement("li");
            const equipos = z.equipos && z.equipos.length ? z.equipos.join(", ") : "Ninguno";
            li.textContent = `Zona: ${z.nombre} — Equipos habituales: ${equipos}`;
            lista.appendChild(li);
        });
    } catch (e) { }
}

$("form-zona").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
        await fetchAPI("/Central/zonas", { method: "POST", body: JSON.stringify({ nombre: $("zona-nombre").value }) });
        mostrarMensaje("Zona creada correctamente.");
        e.target.reset();
        cargarZonas();
    } catch (err) { }
});

// =========================================================
// HÉROES
// =========================================================
async function cargarHeroes() {
    try {
        const heroes = await fetchAPI("/Heroe");
        const tbody = $("tbody-heroes");
        tbody.innerHTML = "";
        $("vacio-heroes").hidden = heroes.length > 0;

        heroes.forEach((h) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${h.id}</td>
                <td>${esc(h.nombre)}</td>
                <td>${h.nivelPoder}</td>
                <td>${h.estrellas} ★</td>
                <td>${esc(h.estado)}</td>
                <td class="acciones">
                    <button type="button" data-accion="detalle" data-id="${h.id}">Ver detalle</button>
                    <button type="button" data-accion="editar" data-id="${h.id}">Editar</button>
                    ${h.estado === "Inactivo"
                        ? `<button type="button" data-accion="recuperar" data-id="${h.id}">Recuperar</button>`
                        : ""}
                </td>`;
            tbody.appendChild(tr);
        });

        // Selects que dependen de la lista de héroes
        llenarSelect($("equipo-heroes"), heroes.filter((h) => h.estado === "Disponible"),
            (h) => `${h.nombre} (${h.estrellas}★)`);
        llenarSelect($("select-heroe-gestion"), heroes,
            (h) => `${h.nombre} (${h.estado})`, "-- Seleccione un héroe --");
    } catch (e) { }
}

async function verDetalleHeroe(id) {
    try {
        const h = await fetchAPI(`/Heroe/${id}`);
        const efectividad = h.cantidadIncidentes === 0
            ? 100
            : Math.round((h.cantidadExitos / h.cantidadIncidentes) * 100);
        const poderes = h.poderes && h.poderes.length
            ? h.poderes.map((p) => `${p.nombre} (${p.tipo})`).join(", ")
            : "Ninguno";

        $("contenido-detalle-heroe").innerHTML = `
            <p><strong>ID:</strong> ${h.id}</p>
            <p><strong>Nombre:</strong> ${esc(h.nombre)}</p>
            <p><strong>Identidad secreta:</strong> ${esc(h.identidadSecreta)}</p>
            <p><strong>Nivel de poder:</strong> ${h.nivelPoder}</p>
            <p><strong>Estrellas:</strong> ${h.estrellas}</p>
            <p><strong>Incidentes:</strong> ${h.cantidadIncidentes} | <strong>Éxitos:</strong> ${h.cantidadExitos} | <strong>Efectividad:</strong> ${efectividad}%</p>
            <p><strong>Poderes:</strong> ${esc(poderes)}</p>
            <p><strong>Estado:</strong> ${esc(h.estado)}</p>`;
        $("detalle-heroe").hidden = false;
    } catch (e) { }
}

async function prepararEdicionHeroe(id) {
    try {
        const h = await fetchAPI(`/Heroe/${id}`);
        $("heroe-id").value = h.id;
        $("heroe-nombre").value = h.nombre;
        $("heroe-identidad").value = h.identidadSecreta;
        $("heroe-nivel").value = h.nivelPoder;

        const ids = (h.poderes || []).map((p) => String(p.id));
        Array.from($("heroe-poderes").options).forEach((o) => { o.selected = ids.includes(o.value); });

        $("btn-cancelar-edicion-heroe").hidden = false;
        $("heroe-nombre").focus();
    } catch (e) { }
}

async function recuperarHeroe(id) {
    if (!confirm("¿Confirmar que el superhéroe completó su recuperación?")) return;
    try {
        await fetchAPI(`/Heroe/${id}/recuperar`, { method: "POST" });
        mostrarMensaje("El superhéroe ahora se encuentra Disponible.");
        cargarHeroes();
    } catch (e) { }
}

alClickearAccion("tbody-heroes", (accion, id) => {
    if (accion === "detalle") verDetalleHeroe(id);
    if (accion === "editar") prepararEdicionHeroe(id);
    if (accion === "recuperar") recuperarHeroe(id);
});

function limpiarFormHeroe() {
    $("form-heroe").reset();
    $("heroe-id").value = "";
    $("btn-cancelar-edicion-heroe").hidden = true;
}

$("form-heroe").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = $("heroe-id").value;
    const payload = {
        nombre: $("heroe-nombre").value,
        identidadSecreta: $("heroe-identidad").value,
        nivelPoder: parseInt($("heroe-nivel").value, 10),
        poderes: valoresSeleccionados($("heroe-poderes")).map((pid) => ({ id: pid }))
    };

    try {
        if (id) {
            await fetchAPI(`/Heroe/${id}`, { method: "PUT", body: JSON.stringify(payload) });
            mostrarMensaje("Superhéroe actualizado correctamente.");
        } else {
            await fetchAPI("/Heroe", { method: "POST", body: JSON.stringify(payload) });
            mostrarMensaje("Superhéroe registrado correctamente.");
        }
        limpiarFormHeroe();
        cargarHeroes();
    } catch (err) { }
});

$("btn-cancelar-edicion-heroe").addEventListener("click", limpiarFormHeroe);
$("btn-cerrar-detalle-heroe").addEventListener("click", () => { $("detalle-heroe").hidden = true; });

// =========================================================
// EQUIPOS
// =========================================================
async function cargarEquipos() {
    try {
        const equipos = await fetchAPI("/Equipo");
        const tbody = $("tbody-equipos");
        tbody.innerHTML = "";
        $("vacio-equipos").hidden = equipos.length > 0;

        equipos.forEach((eq) => {
            const integrantes = (eq.heroes || []).map((h) => `${h.nombre} (${h.estado})`).join(", ") || "—";
            const zonas = (eq.zonas || []).map((z) => z.nombre).join(", ") || "—";
            // Misma fórmula que Equipo.Capacidad(): suma de estrellas * cantidad de integrantes
            const capacidad = (eq.heroes || []).reduce((acc, h) => acc + h.estrellas, 0) * (eq.heroes || []).length;

            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${eq.id}</td>
                <td>${esc(eq.nombre)}</td>
                <td>${esc(integrantes)}</td>
                <td>${esc(zonas)}</td>
                <td>${capacidad}</td>
                <td>${esc(eq.estadoActual)}</td>`;
            tbody.appendChild(tr);
        });

        llenarSelect($("select-equipo-gestion"), equipos, (eq) => eq.nombre, "-- Seleccione un equipo --");
        llenarSelect($("select-equipos-resolver"), equipos, (eq) => `${eq.nombre} (${eq.estadoActual})`);
    } catch (e) { }
}

$("form-equipo").addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
        nombre: $("equipo-nombre").value,
        heroesIds: valoresSeleccionados($("equipo-heroes")),
        zonasIds: valoresSeleccionados($("equipo-zonas"))
    };
    try {
        await fetchAPI("/Equipo", { method: "POST", body: JSON.stringify(payload) });
        mostrarMensaje("Equipo creado correctamente.");
        e.target.reset();
        cargarEquipos();
        cargarHeroes();
        cargarZonas();
    } catch (err) { }
});

$("btn-agregar-heroe-equipo").addEventListener("click", async () => {
    const equipoId = $("select-equipo-gestion").value;
    const heroeId = $("select-heroe-gestion").value;
    if (!equipoId || !heroeId) return mostrarMensaje("Seleccioná un equipo y un héroe.", true);

    try {
        await fetchAPI(`/Equipo/${equipoId}/agregar-heroe/${heroeId}`, { method: "POST" });
        mostrarMensaje("Héroe agregado al equipo.");
        cargarEquipos();
    } catch (e) { }
});

$("btn-quitar-heroe-equipo").addEventListener("click", async () => {
    const equipoId = $("select-equipo-gestion").value;
    const heroeId = $("select-heroe-gestion").value;
    if (!equipoId || !heroeId) return mostrarMensaje("Seleccioná un equipo y un héroe.", true);
    if (!confirm("¿Seguro que querés quitar a este héroe del equipo?")) return;

    try {
        await fetchAPI(`/Equipo/${equipoId}/quitar-heroe/${heroeId}`, { method: "DELETE" });
        mostrarMensaje("Héroe quitado del equipo.");
        cargarEquipos();
    } catch (e) { }
});

// =========================================================
// INCIDENTES
// =========================================================
async function cargarIncidentes() {
    const estado = $("filtro-estado-incidente").value;
    const ruta = estado ? `/Incidente?estado=${encodeURIComponent(estado)}` : "/Incidente";
    try {
        const incidentes = await fetchAPI(ruta);
        const tbody = $("tbody-incidentes");
        tbody.innerHTML = "";
        $("vacio-incidentes").hidden = incidentes.length > 0;

        incidentes.forEach((inc) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${inc.id}</td>
                <td>${esc(inc.descripcion)}</td>
                <td>${esc(inc.tipo)}</td>
                <td>${inc.nivelPrioridad}</td>
                <td>${inc.nivelDificultad}</td>
                <td>${esc(inc.estadoActual)}</td>
                <td class="acciones">
                    <button type="button" data-accion="detalle" data-id="${inc.id}">Gestionar / Ver</button>
                </td>`;
            tbody.appendChild(tr);
        });
    } catch (e) { }
}

async function verDetalleIncidente(id) {
    try {
        const inc = await fetchAPI(`/Incidente/${id}`);
        $("det-inc-id").textContent = inc.id;
        const emergencia = inc.nivelDificultad >= 8 ? " — EMERGENCIA GENERAL (requiere 2 equipos)" : "";
        $("contenido-detalle-incidente").innerHTML = `
            <p><strong>Descripción:</strong> ${esc(inc.descripcion)}</p>
            <p><strong>Reportante:</strong> ${esc(inc.contactoNombre)} (${esc(inc.contactoNumero)})</p>
            <p><strong>Ubicación:</strong> ${esc(inc.ubicacion)}</p>
            <p><strong>Tipo:</strong> ${esc(inc.tipo)} | <strong>Poder requerido:</strong> ${esc(inc.tipoPoder || "ninguno")}</p>
            <p><strong>Dificultad:</strong> ${inc.nivelDificultad}${emergencia} | <strong>Prioridad:</strong> ${inc.nivelPrioridad}</p>
            <p><strong>Estado actual:</strong> ${esc(inc.estadoActual)}</p>`;
        $("detalle-incidente").dataset.incidenteId = inc.id;
        $("detalle-incidente").hidden = false;
    } catch (e) { }
}

alClickearAccion("tbody-incidentes", (accion, id) => {
    if (accion === "detalle") verDetalleIncidente(id);
});

$("form-incidente").addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
        descripcion: $("inc-descripcion").value,
        contactoNombre: $("inc-reportante").value,
        contactoNumero: parseInt($("inc-telefono").value, 10),
        ubicacion: parseFloat($("inc-ubicacion").value),
        tipo: $("inc-tipo").value,
        tipoPoder: $("inc-tipo-poder").value,
        nivelPrioridad: parseInt($("inc-prioridad").value, 10),
        nivelDificultad: parseInt($("inc-dificultad").value, 10)
    };

    try {
        await fetchAPI("/Incidente", { method: "POST", body: JSON.stringify(payload) });
        mostrarMensaje("Incidente registrado correctamente.");
        e.target.reset();
        cargarIncidentes();
    } catch (err) { }
});

async function refrescarTrasCambioIncidente(id) {
    await Promise.all([cargarIncidentes(), cargarEquipos(), cargarHeroes()]);
    verDetalleIncidente(id);
}

$("btn-iniciar-incidente").addEventListener("click", async () => {
    const id = $("detalle-incidente").dataset.incidenteId;
    if (!id) return;
    try {
        await fetchAPI(`/Incidente/${id}/iniciar`, { method: "PATCH" });
        mostrarMensaje("Incidente iniciado (EnCurso).");
        refrescarTrasCambioIncidente(id);
    } catch (err) { }
});

$("btn-finalizar-incidente").addEventListener("click", async () => {
    const id = $("detalle-incidente").dataset.incidenteId;
    if (!id) return;
    if (!confirm("¿Confirmar que el incidente quedó Hecho?")) return;
    try {
        await fetchAPI(`/Incidente/${id}/finalizar`, { method: "PATCH" });
        mostrarMensaje("Incidente marcado como Hecho.");
        refrescarTrasCambioIncidente(id);
    } catch (err) { }
});

$("form-resolver-incidente").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = $("detalle-incidente").dataset.incidenteId;
    const equiposIds = valoresSeleccionados($("select-equipos-resolver"));
    if (!id) return;
    if (equiposIds.length === 0) return mostrarMensaje("Seleccioná al menos un equipo.", true);

    try {
        await fetchAPI(`/Incidente/${id}/resolver`, { method: "POST", body: JSON.stringify(equiposIds) });
        mostrarMensaje("Equipo(s) asignado(s) e incidente resuelto.");
        refrescarTrasCambioIncidente(id);
    } catch (err) { }
});

$("btn-cerrar-detalle-incidente").addEventListener("click", () => { $("detalle-incidente").hidden = true; });

// =========================================================
// INICIALIZACIÓN
// =========================================================
$("btn-cargar-incidentes").addEventListener("click", cargarIncidentes);
$("filtro-estado-incidente").addEventListener("change", cargarIncidentes);
$("btn-cargar-heroes").addEventListener("click", cargarHeroes);
$("btn-cargar-equipos").addEventListener("click", cargarEquipos);
$("btn-cargar-zonas").addEventListener("click", cargarZonas);

window.addEventListener("DOMContentLoaded", () => {
    mostrarSeccion("heroes");
    cargarPoderes();
    cargarZonas();
    cargarHeroes();
    cargarEquipos();
    cargarIncidentes();
});
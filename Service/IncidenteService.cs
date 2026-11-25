using Microsoft.EntityFrameworkCore;
using TuProyecto.Data;
using TuProyecto.Dominio;

namespace TuProyecto.Servicios
{
    public class IncidenteService
    {
        private readonly AppDbContext _db;

        public IncidenteService(AppDbContext db)
        {
            _db = db;
        }

        public IEnumerable<Incidente> ObtenerTodos(EstadoIncidente? estado = null)
        {
            var consulta = _db.Incidentes.AsNoTracking();
            if (estado.HasValue)
                consulta = consulta.Where(i => i.EstadoActual == estado.Value);

            return consulta.OrderByDescending(i => i.Id).ToList();
        }

        public Incidente ObtenerPorId(int id) =>
            _db.Incidentes.FirstOrDefault(i => i.Id == id)
                ?? throw new KeyNotFoundException($"El incidente con ID {id} no existe.");

        public Incidente CrearIncidente(Incidente nuevoIncidente)
        {
            if (string.IsNullOrWhiteSpace(nuevoIncidente.Descripcion))
                throw new InvalidOperationException("La descripción del incidente es obligatoria.");
            if (nuevoIncidente.NivelDificultad < 1)
                throw new InvalidOperationException("El nivel de dificultad debe ser al menos 1.");

            nuevoIncidente.Id = 0;
            nuevoIncidente.EstadoActual = EstadoIncidente.NoHecho;

            _db.Incidentes.Add(nuevoIncidente);
            _db.SaveChanges();
            return nuevoIncidente;
        }

        public void IniciarIncidente(int id)
        {
            var incidente = ObtenerPorId(id);

            if (incidente.EstadoActual != EstadoIncidente.NoHecho)
                throw new InvalidOperationException($"No se puede iniciar el incidente. Estado actual: {incidente.EstadoActual}.");

            incidente.IniciarIncidente();
            _db.SaveChanges();
        }

        // REGLAS DE NEGOCIO PRINCIPALES: asignación y resolución de incidentes
        public void AsignarYResolverIncidente(int incidenteId, List<int>? equiposIds)
        {
            var incidente = ObtenerPorId(incidenteId);

            if (incidente.EstadoActual == EstadoIncidente.Hecho)
                throw new InvalidOperationException("El incidente ya fue resuelto previamente.");

            var ids = (equiposIds ?? new List<int>()).Distinct().ToList();
            if (ids.Count == 0)
                throw new InvalidOperationException("Hay que asignar al menos un equipo.");

            // 1. Emergencia General => al menos 2 equipos
            if (incidente.EsEmergenciaGeneral() && ids.Count < 2)
                throw new InvalidOperationException($"El incidente es una Emergencia General (Dificultad {incidente.NivelDificultad}) y requiere la asignación de al menos 2 equipos.");

            var equipos = _db.Equipos
                .Include(e => e.Heroes).ThenInclude(h => h.Poderes)
                .AsSplitQuery()
                .Where(e => ids.Contains(e.Id))
                .ToList();

            if (equipos.Count != ids.Count)
                throw new KeyNotFoundException("Alguno de los equipos indicados no existe.");

            // 2. Todos los equipos deben estar aptos
            foreach (var equipo in equipos)
            {
                if (!equipo.PuedeParticiparEnMision())
                    throw new InvalidOperationException($"El equipo '{equipo.Nombre}' no está disponible o no tiene el mínimo de 2 integrantes disponibles.");
            }

            // 3. Poder requerido por el incidente (coincide con el nombre o el tipo del poder)
            if (!string.IsNullOrWhiteSpace(incidente.TipoPoder))
            {
                bool tienePoderRequerido = equipos
                    .SelectMany(e => e.Heroes)
                    .SelectMany(h => h.Poderes)
                    .Any(p => p.Nombre.Equals(incidente.TipoPoder, StringComparison.OrdinalIgnoreCase)
                           || p.Tipo.Equals(incidente.TipoPoder, StringComparison.OrdinalIgnoreCase));

                if (!tienePoderRequerido)
                    throw new InvalidOperationException($"Ninguno de los héroes en los equipos asignados posee el poder requerido: '{incidente.TipoPoder}'.");
            }

            // 4. Capacidad combinada vs. dificultad
            int capacidadTotal = equipos.Sum(e => e.Capacidad());
            if (capacidadTotal < incidente.NivelDificultad)
                throw new InvalidOperationException($"La capacidad total combinada ({capacidadTotal}) es insuficiente para resolver la dificultad del incidente ({incidente.NivelDificultad}).");

            // 5. Resolver: el incidente pasa a Hecho y los héroes quedan cansados (Inactivos)
            incidente.IniciarIncidente();
            incidente.FinalizarIncidente();

            foreach (var heroe in equipos.SelectMany(e => e.Heroes).DistinctBy(h => h.Id))
            {
                heroe.CantidadIncidentes++;
                heroe.CantidadExitos++;
                heroe.Cansado();
            }

            _db.SaveChanges(); // todo se guarda junto
        }

        public void FinalizarIncidente(int id)
        {
            var incidente = ObtenerPorId(id);

            if (incidente.EstadoActual != EstadoIncidente.EnCurso)
                throw new InvalidOperationException("Solo se pueden finalizar incidentes que estén EnCurso.");

            incidente.FinalizarIncidente();
            _db.SaveChanges();
        }
    }
}
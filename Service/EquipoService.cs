using Microsoft.EntityFrameworkCore;
using TuProyecto.Data;
using TuProyecto.Dominio;

namespace TuProyecto.Servicios
{
    public class EquipoService
    {
        private const int MIN_INTEGRANTES = 2;
        private const int MAX_INTEGRANTES = 5;

        private readonly AppDbContext _db;
        private readonly HeroeService _heroeService;

        public EquipoService(AppDbContext db, HeroeService heroeService)
        {
            _db = db;
            _heroeService = heroeService;
        }

        private IQueryable<Equipo> ConDetalle() =>
            _db.Equipos
                .Include(e => e.Heroes).ThenInclude(h => h.Poderes)
                .Include(e => e.Zonas)
                .AsSplitQuery();

        public IEnumerable<Equipo> ObtenerTodos() =>
            ConDetalle().AsNoTracking().OrderBy(e => e.Id).ToList();

        public Equipo ObtenerPorId(int id) =>
            ConDetalle().FirstOrDefault(e => e.Id == id)
                ?? throw new KeyNotFoundException($"El equipo con ID {id} no existe.");

        public Equipo CrearEquipo(string nombre, IEnumerable<int>? heroesIds, IEnumerable<int>? zonasIds)
        {
            if (string.IsNullOrWhiteSpace(nombre))
                throw new InvalidOperationException("El nombre del equipo es obligatorio.");

            var hIds = (heroesIds ?? Enumerable.Empty<int>()).Distinct().ToList();
            if (hIds.Count < MIN_INTEGRANTES || hIds.Count > MAX_INTEGRANTES)
                throw new InvalidOperationException($"Un equipo debe crearse con entre {MIN_INTEGRANTES} y {MAX_INTEGRANTES} integrantes.");

            var heroes = _db.Heroes.Where(h => hIds.Contains(h.Id)).ToList();
            if (heroes.Count != hIds.Count)
                throw new InvalidOperationException("Alguno de los héroes indicados no existe.");

            foreach (var h in heroes)
                _heroeService.ValidarDisponibilidadParaOperacion(h.Id);

            var zIds = (zonasIds ?? Enumerable.Empty<int>()).Distinct().ToList();
            var zonas = _db.Zonas.Where(z => zIds.Contains(z.Id)).ToList();
            if (zonas.Count != zIds.Count)
                throw new InvalidOperationException("Alguna de las zonas indicadas no existe.");

            var equipo = new Equipo(nombre.Trim(), heroes, zonas);
            _db.Equipos.Add(equipo);
            _db.SaveChanges();

            return ObtenerPorId(equipo.Id);
        }

        public int ObtenerCapacidadEquipo(int id) => ObtenerPorId(id).Capacidad();

        public void AgregarHeroeAEquipo(int equipoId, int heroeId)
        {
            var equipo = ObtenerPorId(equipoId);

            if (equipo.Heroes.Count >= MAX_INTEGRANTES)
                throw new InvalidOperationException($"El equipo ya alcanzó el límite máximo de {MAX_INTEGRANTES} integrantes.");

            if (equipo.Heroes.Any(h => h.Id == heroeId))
                throw new InvalidOperationException("El héroe ya pertenece a este equipo.");

            // Solo se valida: el héroe queda Inactivo recién cuando el equipo resuelve un incidente.
            _heroeService.ValidarDisponibilidadParaOperacion(heroeId);

            var heroe = _heroeService.ObtenerPorId(heroeId);
            equipo.Heroes.Add(heroe);
            _db.SaveChanges();
        }

        public void QuitarHeroeDeEquipo(int equipoId, int heroeId)
        {
            var equipo = ObtenerPorId(equipoId);

            var heroe = equipo.Heroes.FirstOrDefault(h => h.Id == heroeId)
                ?? throw new InvalidOperationException("El héroe no pertenece a este equipo.");

            if (equipo.Heroes.Count <= MIN_INTEGRANTES)
                throw new InvalidOperationException($"Un equipo no puede quedar con menos de {MIN_INTEGRANTES} integrantes.");

            equipo.Heroes.Remove(heroe);
            _db.SaveChanges();
        }
    }
}
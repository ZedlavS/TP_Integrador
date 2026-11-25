using Microsoft.EntityFrameworkCore;
using TuProyecto.Data;
using TuProyecto.Dominio;

namespace TuProyecto.Servicios
{
    public class HeroeService
    {
        private readonly AppDbContext _db;

        public HeroeService(AppDbContext db)
        {
            _db = db;
        }

        public IEnumerable<Heroe> ObtenerTodos() =>
            _db.Heroes.AsNoTracking().Include(h => h.Poderes).OrderBy(h => h.Id).ToList();

        public Heroe ObtenerPorId(int id) =>
            _db.Heroes.Include(h => h.Poderes).FirstOrDefault(h => h.Id == id)
                ?? throw new KeyNotFoundException($"El héroe con ID {id} no existe.");

        public Heroe CrearHeroe(Heroe nuevoHeroe)
        {
            ValidarDatos(nuevoHeroe);

            nuevoHeroe.Id = 0;
            nuevoHeroe.Estado = EstadoHeroe.Disponible;
            nuevoHeroe.CantidadExitos = 0;
            nuevoHeroe.CantidadIncidentes = 0;
            nuevoHeroe.Poderes = CargarPoderes(nuevoHeroe.Poderes);

            _db.Heroes.Add(nuevoHeroe);
            _db.SaveChanges();
            return nuevoHeroe;
        }

        public Heroe ActualizarHeroe(int id, Heroe datos)
        {
            ValidarDatos(datos);

            var heroe = ObtenerPorId(id);
            heroe.Nombre = datos.Nombre.Trim();
            heroe.IdentidadSecreta = datos.IdentidadSecreta.Trim();
            heroe.NivelPoder = datos.NivelPoder;

            var poderes = CargarPoderes(datos.Poderes);
            heroe.Poderes.Clear();
            foreach (var p in poderes) heroe.Poderes.Add(p);

            _db.SaveChanges();
            return heroe;
        }

        public bool EstaDisponible(int heroeId) =>
            ObtenerPorId(heroeId).Estado == EstadoHeroe.Disponible;

        // Método único de validación de disponibilidad
        public void ValidarDisponibilidadParaOperacion(int heroeId)
        {
            var heroe = ObtenerPorId(heroeId);

            if (heroe.Estado == EstadoHeroe.EnMision)
                throw new InvalidOperationException($"El héroe '{heroe.Nombre}' ya se encuentra En Misión con otro equipo.");

            if (heroe.Estado == EstadoHeroe.Herido)
                throw new InvalidOperationException($"El héroe '{heroe.Nombre}' está Herido y no puede participar de ninguna operación.");

            if (heroe.Estado == EstadoHeroe.Inactivo)
                throw new InvalidOperationException($"El héroe '{heroe.Nombre}' está Inactivo/Cansado y debe recuperarse antes de participar.");
        }

        public void RegistrarDano(int heroeId)
        {
            var heroe = ObtenerPorId(heroeId);
            heroe.RecibirDano();
            _db.SaveChanges();
        }

        public void RecuperarHeroe(int heroeId)
        {
            var heroe = ObtenerPorId(heroeId);

            if (heroe.Estado != EstadoHeroe.Inactivo)
                throw new InvalidOperationException($"Solo se puede recuperar a un héroe Inactivo. Estado actual: {heroe.Estado}.");

            heroe.Recuperar();
            _db.SaveChanges();
        }

        public void RegistrarResultadoIncidente(int heroeId, bool exito)
        {
            var heroe = ObtenerPorId(heroeId);

            heroe.CantidadIncidentes++;
            if (exito)
            {
                heroe.CantidadExitos++;
                heroe.Cansado();
            }
            else
            {
                heroe.RecibirDano();
            }

            _db.SaveChanges();
        }

        public void AsignarAMision(int heroeId)
        {
            ValidarDisponibilidadParaOperacion(heroeId);
            var heroe = ObtenerPorId(heroeId);
            heroe.Estado = EstadoHeroe.EnMision;
            _db.SaveChanges();
        }

        public void FinalizarMision(int heroeId)
        {
            var heroe = ObtenerPorId(heroeId);

            if (heroe.Estado == EstadoHeroe.EnMision)
            {
                heroe.Estado = EstadoHeroe.Inactivo;
                _db.SaveChanges();
            }
        }

        // ----- helpers -----
        private static void ValidarDatos(Heroe h)
        {
            if (string.IsNullOrWhiteSpace(h.Nombre))
                throw new InvalidOperationException("El nombre del héroe es obligatorio.");
            if (string.IsNullOrWhiteSpace(h.IdentidadSecreta))
                throw new InvalidOperationException("La identidad secreta es obligatoria.");
            if (h.NivelPoder < 1 || h.NivelPoder > 10)
                throw new InvalidOperationException("El nivel de poder debe estar entre 1 y 10.");
        }

        private List<Poder> CargarPoderes(IEnumerable<Poder>? poderes)
        {
            var ids = (poderes ?? Enumerable.Empty<Poder>())
                .Select(p => p.Id).Where(i => i > 0).Distinct().ToList();

            if (ids.Count == 0) return new List<Poder>();

            var cargados = _db.Poderes.Where(p => ids.Contains(p.Id)).ToList();
            if (cargados.Count != ids.Count)
                throw new InvalidOperationException("Alguno de los poderes indicados no existe.");

            return cargados;
        }
    }
}
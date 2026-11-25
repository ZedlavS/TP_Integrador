using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TuProyecto.Data;
using TuProyecto.Dominio;

public record CrearZonaRequest(string Nombre);

[ApiController]
[Route("api/[controller]")]
public class CentralController : ControllerBase
{
    private readonly AppDbContext _db;

    public CentralController(AppDbContext db)
    {
        _db = db;
    }

    // Zonas con los equipos que las cubren habitualmente
    [HttpGet("zonas")]
    public IActionResult GetZonas()
    {
        var zonas = _db.Zonas.AsNoTracking().OrderBy(z => z.Nombre).ToList();
        var equipos = _db.Equipos.AsNoTracking().Include(e => e.Zonas).ToList();

        var resultado = zonas.Select(z => new
        {
            z.Id,
            z.Nombre,
            Equipos = equipos
                .Where(e => e.Zonas.Any(x => x.Id == z.Id))
                .Select(e => e.Nombre)
                .ToList()
        });

        return Ok(resultado);
    }

    [HttpPost("zonas")]
    public IActionResult CrearZona([FromBody] CrearZonaRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Nombre))
            return BadRequest(new { mensaje = "El nombre de la zona es obligatorio." });

        var nombre = request.Nombre.Trim();
        if (_db.Zonas.Any(z => z.Nombre == nombre))
            return BadRequest(new { mensaje = $"Ya existe una zona llamada '{nombre}'." });

        var zona = new Zona(nombre);
        _db.Zonas.Add(zona);
        _db.SaveChanges();
        return Ok(zona);
    }

    // Resumen real de la central
    [HttpGet("estado-global")]
    public IActionResult GetEstadoGlobal()
    {
        return Ok(new
        {
            IncidentesNoHechos = _db.Incidentes.Count(i => i.EstadoActual == EstadoIncidente.NoHecho),
            IncidentesEnCurso = _db.Incidentes.Count(i => i.EstadoActual == EstadoIncidente.EnCurso),
            IncidentesHechos = _db.Incidentes.Count(i => i.EstadoActual == EstadoIncidente.Hecho),
            HeroesDisponibles = _db.Heroes.Count(h => h.Estado == EstadoHeroe.Disponible),
            EquiposDisponibles = _db.Equipos.Count(e => e.EstadoActual == EstadoEquipo.Disponible)
        });
    }
}
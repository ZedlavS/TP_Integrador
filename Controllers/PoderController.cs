using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TuProyecto.Data;
using TuProyecto.Dominio;

[ApiController]
[Route("api/[controller]")]
public class PoderController : ControllerBase
{
    private readonly AppDbContext _db;

    public PoderController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public ActionResult<IEnumerable<Poder>> GetAll()
    {
        return Ok(_db.Poderes.AsNoTracking().OrderBy(p => p.Nombre).ToList());
    }

    [HttpPost]
    public ActionResult<Poder> Create([FromBody] Poder nuevoPoder)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        if (string.IsNullOrWhiteSpace(nuevoPoder.Nombre) || string.IsNullOrWhiteSpace(nuevoPoder.Tipo))
            return BadRequest(new { mensaje = "El nombre y el tipo del poder son obligatorios." });

        nuevoPoder.Id = 0;
        nuevoPoder.Nombre = nuevoPoder.Nombre.Trim();
        nuevoPoder.Tipo = nuevoPoder.Tipo.Trim();

        _db.Poderes.Add(nuevoPoder);
        _db.SaveChanges();
        return Ok(nuevoPoder);
    }
}
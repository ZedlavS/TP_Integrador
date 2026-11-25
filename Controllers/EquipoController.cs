using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;
using TuProyecto.Dominio;
using TuProyecto.Servicios;

namespace TuProyecto.Controllers
{
    public record CrearEquipoRequest(string Nombre, List<int>? HeroesIds, List<int>? ZonasIds);

    [ApiController]
    [Route("api/[controller]")]
    public class EquipoController : ControllerBase
    {
        private readonly EquipoService _equipoService;

        public EquipoController(EquipoService equipoService)
        {
            _equipoService = equipoService;
        }

        [HttpGet]
        public ActionResult<IEnumerable<Equipo>> GetAll()
        {
            return Ok(_equipoService.ObtenerTodos());
        }

        [HttpGet("{id}")]
        public ActionResult<Equipo> GetById(int id)
        {
            try
            {
                return Ok(_equipoService.ObtenerPorId(id));
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { mensaje = ex.Message });
            }
        }

        [HttpPost]
        public ActionResult<Equipo> Create([FromBody] CrearEquipoRequest request)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            try
            {
                var equipoCreado = _equipoService.CrearEquipo(request.Nombre, request.HeroesIds, request.ZonasIds);
                return CreatedAtAction(nameof(GetById), new { id = equipoCreado.Id }, equipoCreado);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { mensaje = ex.Message });
            }
        }

        [HttpGet("{id}/capacidad")]
        public IActionResult GetCapacidad(int id)
        {
            try
            {
                int capacidad = _equipoService.ObtenerCapacidadEquipo(id);
                return Ok(new { equipoId = id, capacidad });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { mensaje = ex.Message });
            }
        }

        [HttpPost("{id}/agregar-heroe/{heroeId}")]
        public IActionResult AgregarHeroe(int id, int heroeId)
        {
            try
            {
                _equipoService.AgregarHeroeAEquipo(id, heroeId);
                return Ok(new { mensaje = $"Héroe {heroeId} agregado al equipo {id} con éxito." });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { mensaje = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { mensaje = ex.Message });
            }
        }

        [HttpDelete("{id}/quitar-heroe/{heroeId}")]
        public IActionResult QuitarHeroe(int id, int heroeId)
        {
            try
            {
                _equipoService.QuitarHeroeDeEquipo(id, heroeId);
                return Ok(new { mensaje = $"Héroe {heroeId} quitado del equipo {id}." });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { mensaje = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { mensaje = ex.Message });
            }
        }
    }
}
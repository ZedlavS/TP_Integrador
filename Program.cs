using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using TuProyecto.Data;
using TuProyecto.Servicios;
using System.Text.Json.Serialization;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCors(options =>
{
    options.AddPolicy("PermitirTodo", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString))
);

// Los servicios usan AppDbContext, por eso deben ser Scoped (uno por request).
builder.Services.AddScoped<HeroeService>();
builder.Services.AddScoped<EquipoService>();
builder.Services.AddScoped<IncidenteService>();

// Los enums viajan como texto ("Disponible", "EnMision") en vez de números.
builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

var front = new PhysicalFileProvider(Path.Combine(builder.Environment.ContentRootPath, "Frontend"));
app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = front });
app.UseStaticFiles(new StaticFileOptions { FileProvider = front });

app.UseCors("PermitirTodo");

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}
else
{
    // En desarrollo se omite para que el front pueda llamar por http://localhost:5075 sin redirecciones.
    app.UseHttpsRedirection();
}

app.UseAuthorization();

app.MapControllers();

app.Run();
using System.Text;
using Backend.Models;
using Backend.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;


DotNetEnv.Env.TraversePath().Load();

var cargadas = DotNetEnv.Env.TraversePath().Load().ToList();
Console.WriteLine($"[ENV] Dir actual: {Directory.GetCurrentDirectory()} | Variables cargadas: {cargadas.Count}");

var builder = WebApplication.CreateBuilder(args);

Console.WriteLine("Correo:Host = " + builder.Configuration["Correo:Host"]);
Console.WriteLine("Correo:Port = " + builder.Configuration["Correo:Port"]);
Console.WriteLine("Correo:UsarSsl = " + builder.Configuration["Correo:UsarSsl"]);


builder.Services.AddControllers();
builder.Services.AddMemoryCache();

// Opciones de Bizagi y Correo
builder.Services.Configure<BizagiOptions>(builder.Configuration.GetSection("Bizagi"));
builder.Services.Configure<CorreoOptions>(builder.Configuration.GetSection("Correo"));
builder.Services.Configure<SeguridadOptions>(builder.Configuration.GetSection("Seguridad"));

// Servicio de notificaciones - singleton para soportar ejecución segura en segundo plano
builder.Services.AddSingleton<NotificacionService>();
builder.Services.AddSingleton<AesGcmCryptoService>();


// HttpClients tipados
Func<HttpMessageHandler> CrearHandlerBizagi = () =>
{
    var handler = new HttpClientHandler();
    if (builder.Environment.IsDevelopment())
    {
        handler.ServerCertificateCustomValidationCallback =
            HttpClientHandler.DangerousAcceptAnyServerCertificateValidator;
        // handler.SslProtocols = System.Security.Authentication.SslProtocols.Tls12 |
        // System.Security.Authentication.SslProtocols.Tls13;
    }
    return handler;
};

builder.Services.AddHttpClient<BizagiAuthService>()
    .ConfigurePrimaryHttpMessageHandler(CrearHandlerBizagi);

builder.Services.AddHttpClient<BizagiCatalogosService>()
    .ConfigurePrimaryHttpMessageHandler(CrearHandlerBizagi);

builder.Services.AddHttpClient<BizagiService>()
    .ConfigurePrimaryHttpMessageHandler(CrearHandlerBizagi);

// CORS estricto para Angular local
builder.Services.AddCors(options =>
{
    options.AddPolicy("AngularPolicy", policy =>
        policy.WithOrigins("http://localhost:4200")
              .AllowAnyHeader()
              .AllowAnyMethod());
});


// Validar que las variables críticas existan en .env
var jwtKeyRaw = builder.Configuration["Jwt:Key"];
var bizagiBaseUrl = builder.Configuration["Bizagi:BaseUrl"];
var bizagiClientId = builder.Configuration["Bizagi:ClientId"];
var bizagiClientSecret = builder.Configuration["Bizagi:ClientSecret"];
var bizagiProcessId = builder.Configuration["Bizagi:ProcessId"];
var cacheHorasValido = int.TryParse(builder.Configuration["Bizagi:CacheCatalogosHoras"], out var cacheHoras) && cacheHoras > 0;

if (string.IsNullOrWhiteSpace(jwtKeyRaw) ||
    string.IsNullOrWhiteSpace(bizagiBaseUrl) ||
    string.IsNullOrWhiteSpace(bizagiClientId) ||
    string.IsNullOrWhiteSpace(bizagiClientSecret) ||
    string.IsNullOrWhiteSpace(bizagiProcessId) ||
    !cacheHorasValido)
{
    throw new InvalidOperationException(
        "Faltan variables obligatorias o inválidas en .env (Jwt__Key o configuración de Bizagi).");
}

// Autenticación JWT del portal
var jwtKey = Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]!);
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(jwtKey)
        };
    });


var encryptionKeyRaw = builder.Configuration["Seguridad:EncryptionKey"];
if (string.IsNullOrWhiteSpace(encryptionKeyRaw))
{
    throw new InvalidOperationException("Falta la variable obligatoria Seguridad__EncryptionKey en .env.");
}

try
{
    var keyBytes = Convert.FromBase64String(encryptionKeyRaw);
    if (keyBytes.Length != 32)
    {
        throw new InvalidOperationException(
            $"Seguridad__EncryptionKey debe tener exactamente 32 bytes (256 bits). Longitud actual: {keyBytes.Length} bytes.");
    }
}
catch (FormatException)
{
    throw new InvalidOperationException("Seguridad__EncryptionKey no tiene un formato Base64 válido.");
}

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("NotificacionesEnviar", policy =>
        policy.RequireAuthenticatedUser()
              .RequireClaim("scope", "notificaciones.enviar"));
});

var app = builder.Build();

//app.UseHttpsRedirection();
app.UseCors("AngularPolicy");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapGet("/", () => Results.Ok(new { estado = "Backend Portal Crédito activo" }));
app.Run();
using System.Globalization;
using System.Net;
using System.Text;
using Backend.Models;
using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Options;
using MimeKit;
using MimeKit.Utils;

namespace Backend.Services;

public class NotificacionService
{
    private static readonly CultureInfo CulturaMoneda = CultureInfo.GetCultureInfo("en-US");
    private readonly CorreoOptions _options;
    private readonly ILogger<NotificacionService> _logger;

    public NotificacionService(
        IOptions<CorreoOptions> options,
        ILogger<NotificacionService> logger)
    {
        _options = options.Value;
        _logger = logger;
    }

    private sealed record PlantillaEstado(
        string AsuntoEstado,
        string Etiqueta,
        string MensajePrincipal,
        string ColorTexto,
        string ColorFondo,
        string ColorBorde);

    private static PlantillaEstado ResolverPlantilla(string etapa, bool aprobado) =>
        (etapa.Trim().ToUpperInvariant(), aprobado) switch
        {
            ("ANALISTA", true) => new(
                "En proceso de aprobación",
                "EN PROCESO DE APROBACIÓN",
                "Le informamos que su caso está en estado de aprobación. Su solicitud ha superado el preanálisis y fue enviada a aprobación.",
                "#1565c0", "#e8f1fb", "#bbdefb"),

            ("ANALISTA", false) => new(
                "Solicitud negada",
                "NEGADO POR EL ANALISTA DE CRÉDITO",
                "Le informamos que su solicitud de crédito ha sido negada por el analista de crédito.",
                "#c62828", "#fdecea", "#f5c2c0"),

            ("APROBADOR", true) => new(
                "Solicitud aprobada",
                "SOLICITUD APROBADA",
                "Nos complace informarle que su solicitud de crédito fue aprobada satisfactoriamente.",
                "#00693c", "#e3f3ea", "#b7e4c7"),

            ("APROBADOR", false) => new(
                "Caso devuelto para ajustes",
                "DEVUELTO AL ANALISTA",
                "Le informamos que su caso fue devuelto al analista de crédito para realizar ajustes. Le notificaremos nuevamente cuando continúe el proceso.",
                "#b45309", "#fef3c7", "#fcd34d"),

            _ => throw new InvalidOperationException($"Combinación de etapa/estado no soportada: {etapa} / {aprobado}")
        };

    public async Task EnviarCorreoAsync(

        NotificacionRequest request,
        string trackingId,
        CancellationToken cancellationToken = default)
    {
        var idCasoLimpio = request.IdCaso.Trim();
        var identificacionLimpia = request.Identificacion.Trim();
        var aprobado = request.Aprobado == true;
        var plantilla = ResolverPlantilla(request.Etapa, aprobado);
        var asuntoFinal = $"{idCasoLimpio} - {plantilla.AsuntoEstado} - {identificacionLimpia}";

        var remitenteCorreo = _options.RemitenteCorreo.Trim();
        var remitente = new MailboxAddress(_options.RemitenteNombre, remitenteCorreo);
        var dominioRemitente = remitente.Address.Contains('@')
            ? remitente.Address.Split('@')[1]
            : "notificaciones.local";

        var mensaje = new MimeMessage
        {
            MessageId = MimeUtils.GenerateMessageId(dominioRemitente)
        };
        mensaje.Headers.Add("Auto-Submitted", "auto-generated");
        mensaje.From.Add(remitente);
        mensaje.To.Add(MailboxAddress.Parse(request.Destinatario.Trim()));
        mensaje.Subject = asuntoFinal;

        var nombreCompleto = ObtenerNombreCompleto(request);
        var filasDetalle = ObtenerFilasDetalle(request);

        // Al incluir TextBody y HtmlBody, MailKit arma automáticamente multipart/alternative
        var bodyBuilder = new BodyBuilder
        {
            TextBody = ConstruirCuerpoTexto(idCasoLimpio, nombreCompleto, plantilla, filasDetalle),
            HtmlBody = ConstruirCuerpoHtml(idCasoLimpio, nombreCompleto, plantilla, filasDetalle)
        };
        mensaje.Body = bodyBuilder.ToMessageBody();

        using var client = new SmtpClient();

        var seguridad = _options.UsarSsl
            ? SecureSocketOptions.StartTls
            : SecureSocketOptions.None;

        await client.ConnectAsync(_options.Host, _options.Port, seguridad, cancellationToken);

        if (_options.RequiereAutenticacion && !string.IsNullOrWhiteSpace(_options.Usuario))
        {
            await client.AuthenticateAsync(_options.Usuario, _options.Password, cancellationToken);
        }

        await client.SendAsync(mensaje, cancellationToken);
        await client.DisconnectAsync(true, cancellationToken);

        _logger.LogInformation(
            "Correo enviado correctamente. TrackingId: {TrackingId} | Caso: {IdCaso} | Etapa: {Etapa} | Aprobado: {Aprobado}",
            trackingId,
            idCasoLimpio,
            request.Etapa,
            aprobado);
    }

    private static string ObtenerNombreCompleto(NotificacionRequest request)
    {
        var nombres = request.Nombres?.Trim() ?? string.Empty;
        var apellidos = request.Apellidos?.Trim() ?? string.Empty;
        var nombreCompleto = $"{nombres} {apellidos}".Trim();

        return string.IsNullOrWhiteSpace(nombreCompleto) ? "Cliente" : nombreCompleto;
    }

    private static List<(string Etiqueta, string Valor, bool EsDestacado)> ObtenerFilasDetalle(NotificacionRequest request)
    {
        // Validación campos a futuro a integrar
        var filasDetalle = new List<(string Etiqueta, string Valor, bool EsDestacado)>();

        if (!string.IsNullOrWhiteSpace(request.Identificacion))
            filasDetalle.Add(("Identificación", request.Identificacion.Trim(), false));

        if (request.Ingresos.HasValue)
            filasDetalle.Add(("Ingresos", FormatearMoneda(request.Ingresos.Value), false));

        if (request.Egresos.HasValue)
            filasDetalle.Add(("Egresos", FormatearMoneda(request.Egresos.Value), false));

        if (request.Total.HasValue)
            filasDetalle.Add(("Total", FormatearMoneda(request.Total.Value), true));

        return filasDetalle;
    }

    private static string ConstruirCuerpoTexto(
        string idCaso,
        string nombreCompleto,
        PlantillaEstado plantilla,
        List<(string Etiqueta, string Valor, bool EsDestacado)> filasDetalle)
    {
        var sb = new StringBuilder();
        sb.AppendLine("Notificación de Solicitud de Crédito");
        sb.AppendLine($"Caso #{idCaso}");
        sb.AppendLine($"Estado: {plantilla.Etiqueta}");
        sb.AppendLine();
        sb.AppendLine($"Estimado/a {nombreCompleto},");
        sb.AppendLine($"{plantilla.MensajePrincipal} A continuación el detalle:");
        sb.AppendLine();

        foreach (var (etiqueta, valor, _) in filasDetalle)
        {
            sb.AppendLine($"- {etiqueta}: {valor}");
        }

        sb.AppendLine();
        sb.AppendLine("Este es un mensaje automático, por favor no responder a este correo.");
        return sb.ToString();
    }

    private static string ConstruirCuerpoHtml(
        string idCaso,
        string nombreCompleto,
        PlantillaEstado plantilla,
        List<(string Etiqueta, string Valor, bool EsDestacado)> filasDetalle)
    {
        var nombreSeguro = WebUtility.HtmlEncode(nombreCompleto);
        var idCasoSeguro = WebUtility.HtmlEncode(idCaso);

        var sbFilas = new StringBuilder();
        for (var i = 0; i < filasDetalle.Count; i++)
        {
            var (etiqueta, valor, esDestacado) = filasDetalle[i];
            var fondoFila = esDestacado
                ? "#e3f3ea"
                : (i % 2 == 0 ? "#ffffff" : "#f4faf6");
            var pesoValor = esDestacado ? "700" : "400";
            var colorValor = esDestacado ? "#005c34" : "#2d3748";

            sbFilas.AppendLine($"""
                <tr style="background-color: {fondoFila};">
                    <td style="padding: 11px 14px; border-bottom: 1px solid #d5e8dc; color: #1b4332; font-weight: 600; width: 45%;">{WebUtility.HtmlEncode(etiqueta)}</td>
                    <td style="padding: 11px 14px; border-bottom: 1px solid #d5e8dc; color: {colorValor}; font-weight: {pesoValor}; text-align: right;">{WebUtility.HtmlEncode(valor)}</td>
                </tr>
                """);
        }

        return $"""
            <div style="background-color: #f2f7f4; padding: 24px 12px; font-family: 'Segoe UI', Arial, sans-serif;">
                <div style="max-width: 580px; margin: 0 auto; background-color: #ffffff; border: 1px solid #d5e8dc; border-radius: 8px; overflow: hidden;">
                    <div style="background-color: #00693c; padding: 20px 24px; color: #ffffff;">
                        <h2 style="margin: 0; font-size: 20px; font-weight: 600;">Notificación de Solicitud de Crédito</h2>
                        <p style="margin: 6px 0 0 0; font-size: 13px; color: #d8f3e5;">Caso #{idCasoSeguro}</p>
                    </div>

                    <div style="padding: 24px; color: #2d3748; font-size: 14px; line-height: 1.6;">
                        <div style="display: inline-block; padding: 6px 12px; margin-bottom: 16px; border-radius: 4px; background-color: {plantilla.ColorFondo}; border: 1px solid {plantilla.ColorBorde}; color: {plantilla.ColorTexto}; font-size: 12px; font-weight: 700; letter-spacing: 0.4px;">
                            {WebUtility.HtmlEncode(plantilla.Etiqueta)}
                        </div>

                        <p style="margin-top: 0;">Estimado/a <strong>{nombreSeguro}</strong>,</p>
                        <p>{WebUtility.HtmlEncode(plantilla.MensajePrincipal)} A continuación el detalle:</p>

                        <table style="border-collapse: collapse; width: 100%; margin: 20px 0; border: 1px solid #c6e2d0; border-radius: 6px; overflow: hidden;">
                            <thead>
                                <tr style="background-color: #00824b; color: #ffffff;">
                                    <th style="padding: 10px 14px; text-align: left; font-size: 13px; letter-spacing: 0.3px;">Detalle</th>
                                    <th style="padding: 10px 14px; text-align: right; font-size: 13px; letter-spacing: 0.3px;">Valor</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sbFilas}
                            </tbody>
                        </table>

                        <p style="font-size: 12px; color: #6b7c74; margin-bottom: 0; padding-top: 12px; border-top: 1px solid #e6f0ea;">
                            Este es un mensaje automático, por favor no responder a este correo.
                        </p>
                    </div>
                </div>
            </div>
            """;
    }

    private static string FormatearMoneda(decimal monto) => monto.ToString("C2", CulturaMoneda);
}
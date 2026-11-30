using System.Security.Cryptography;
using System.Text;
using Backend.Models;
using Microsoft.Extensions.Options;

namespace Backend.Services;

public class AesGcmCryptoService
{
    private const int IvSizeBytes = 12;   // Estándar recomendado por NIST para AES-GCM
    private const int TagSizeBytes = 16;  // 128 bits de autenticación
    private readonly byte[] _key;

    public AesGcmCryptoService(IOptions<SeguridadOptions> options)
    {
        var keyBase64 = options.Value.EncryptionKey;
        if (string.IsNullOrWhiteSpace(keyBase64))
        {
            throw new InvalidOperationException("Seguridad__EncryptionKey no está configurada.");
        }

        _key = Convert.FromBase64String(keyBase64);
        if (_key.Length != 32)
        {
            throw new InvalidOperationException("La llave AES-256-GCM debe tener exactamente 32 bytes.");
        }
    }

    public string Descifrar(
        string ivBase64,
        string ciphertextBase64,
        string tagBase64,
        string associatedData)
    {
        byte[] iv;
        byte[] ciphertext;
        byte[] tag;

        try
        {
            iv = Convert.FromBase64String(ivBase64);
            ciphertext = Convert.FromBase64String(ciphertextBase64);
            tag = Convert.FromBase64String(tagBase64);
        }
        catch (FormatException ex)
        {
            throw new CryptographicException("El paquete cifrado no tiene un formato Base64 válido.", ex);
        }

        if (iv.Length != IvSizeBytes)
        {
            throw new CryptographicException($"El IV debe tener {IvSizeBytes} bytes.");
        }

        if (tag.Length != TagSizeBytes)
        {
            throw new CryptographicException($"El Tag debe tener {TagSizeBytes} bytes.");
        }

        var plaintext = new byte[ciphertext.Length];
        var aad = Encoding.UTF8.GetBytes(associatedData.Trim());

        // Constructor explícito de .NET 8 con tamaño de Tag (evita advertencia SYSLIB0053)
        using var aesGcm = new AesGcm(_key, TagSizeBytes);
        aesGcm.Decrypt(iv, ciphertext, tag, plaintext, aad);

        return Encoding.UTF8.GetString(plaintext);
    }
}
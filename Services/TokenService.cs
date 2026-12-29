using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;

namespace Bhangerwale.Services;

public sealed record TokenPayload(int UserId, string Email, string Role);

public interface ITokenService
{
    string CreateToken(TokenPayload payload);
    TokenPayload? ValidateToken(string? token);
}

public sealed class DataProtectionTokenService : ITokenService
{
    private static readonly TimeSpan TokenLifetime = TimeSpan.FromDays(7);
    private readonly ITimeLimitedDataProtector _protector;

    public DataProtectionTokenService(IDataProtectionProvider dataProtectionProvider)
    {
        _protector = dataProtectionProvider
            .CreateProtector("Bhangerwale.AuthToken.v1")
            .ToTimeLimitedDataProtector();
    }

    public string CreateToken(TokenPayload payload)
    {
        var json = JsonSerializer.Serialize(payload);
        return _protector.Protect(json, TokenLifetime);
    }

    public TokenPayload? ValidateToken(string? token)
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            return null;
        }

        try
        {
            var json = _protector.Unprotect(token);
            return JsonSerializer.Deserialize<TokenPayload>(json);
        }
        catch
        {
            return null;
        }
    }
}

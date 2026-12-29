using Bhangerwale.Data;
using Bhangerwale.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using UserEntity = Bhangerwale.Data.Entities.User;

namespace Bhangerwale.Services;

public interface IAuthService
{
    Task<(bool Success, int StatusCode, string? Error, AuthResponse? Response)> RegisterAsync(
        RegisterRequest request,
        CancellationToken cancellationToken = default);

    Task<(bool Success, int StatusCode, string? Error, AuthResponse? Response)> LoginAsync(
        LoginRequest request,
        CancellationToken cancellationToken = default);
}

public sealed class EfAuthService : IAuthService
{
    private const string BootstrapAdminRoleName = "admin";
    private const string DefaultUserRoleName = "manager";

    private readonly AppDbContext _db;
    private readonly ITokenService _tokenService;
    private readonly PasswordHasher<UserEntity> _passwordHasher = new();

    public EfAuthService(AppDbContext db, ITokenService tokenService)
    {
        _db = db;
        _tokenService = tokenService;
    }

    public async Task<(bool Success, int StatusCode, string? Error, AuthResponse? Response)> RegisterAsync(
        RegisterRequest request,
        CancellationToken cancellationToken = default)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var fullName = request.FullName.Trim();

        var exists = await _db.Users.AnyAsync(u => u.Email == normalizedEmail, cancellationToken);
        if (exists)
        {
            return (false, StatusCodes.Status409Conflict, "An account with this email already exists.", null);
        }

        var isFirstUser = !await _db.Users.AnyAsync(cancellationToken);
        var targetRoleName = isFirstUser ? BootstrapAdminRoleName : DefaultUserRoleName;

        var assignedRole = await _db.Roles
            .FirstOrDefaultAsync(r => r.RoleName == targetRoleName, cancellationToken);
        if (assignedRole is null)
        {
            return (false, StatusCodes.Status500InternalServerError, "Default user role is not configured.", null);
        }

        var newUser = new UserEntity
        {
            FullName = fullName,
            Email = normalizedEmail,
            RoleId = assignedRole.RoleId,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
        };
        newUser.PasswordHash = _passwordHasher.HashPassword(newUser, request.Password);

        _db.Users.Add(newUser);
        await _db.SaveChangesAsync(cancellationToken);

        var response = CreateAuthResponse(newUser, assignedRole.RoleName, "Account created successfully.");
        return (true, StatusCodes.Status201Created, null, response);
    }

    public async Task<(bool Success, int StatusCode, string? Error, AuthResponse? Response)> LoginAsync(
        LoginRequest request,
        CancellationToken cancellationToken = default)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        var user = await _db.Users
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Email == normalizedEmail, cancellationToken);

        if (user is null)
        {
            return (false, StatusCodes.Status401Unauthorized, "Invalid email or password.", null);
        }

        if (!user.IsActive)
        {
            return (false, StatusCodes.Status403Forbidden, "This account is currently inactive.", null);
        }

        var verification = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
        if (verification == PasswordVerificationResult.Failed)
        {
            return (false, StatusCodes.Status401Unauthorized, "Invalid email or password.", null);
        }

        var response = CreateAuthResponse(user, user.Role.RoleName, "Signed in successfully.");
        return (true, StatusCodes.Status200OK, null, response);
    }

    private AuthResponse CreateAuthResponse(UserEntity user, string roleName, string message)
    {
        var token = _tokenService.CreateToken(new TokenPayload(user.UserId, user.Email, roleName));

        return new AuthResponse(
            token,
            new UserProfile(user.UserId, user.FullName, user.Email, roleName),
            message);
    }
}

using Npgsql;

string conn =
    Environment.GetEnvironmentVariable("E2E_DB_CONNECTION")
    ?? "Host=192.168.1.100;Port=5432;Database=GssSupportFlow;Username=postgres;Password=GssSupport2026!";

string username = args.Length > 0 ? args[0] : "e2e_solicitante";

await using var db = new NpgsqlConnection(conn);
await db.OpenAsync();

await using var cmd = new NpgsqlCommand(
    """UPDATE users SET "EmailConfirmed" = TRUE WHERE "Username" = @u RETURNING "Id";""",
    db);
cmd.Parameters.AddWithValue("u", username);
object? id = await cmd.ExecuteScalarAsync();
Console.WriteLine(id is null ? "NOT_FOUND" : $"OK userId={id}");

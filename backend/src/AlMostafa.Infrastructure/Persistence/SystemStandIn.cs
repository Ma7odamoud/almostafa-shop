using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace AlMostafa.Infrastructure.Persistence;

/// <summary>
/// For development and tests only (<c>Database:CreateSystemStandIn</c>): a minimal copy of the shop system's
/// fabric tables and of the view the website reads (<c>dbo.v_website_fabrics</c>, created by the system's
/// migration 10). In the real cloud database the shop system creates these; this never runs there because it does
/// nothing when <c>dbo.fabrics</c> already exists.
/// </summary>
public static class SystemStandIn
{
    public const string ConfigKey = "Database:CreateSystemStandIn";

    private static readonly string[] Batches =
    [
        """
        CREATE TABLE dbo.fabric_types (
          id INT IDENTITY(1,1) CONSTRAINT PK_fabric_types PRIMARY KEY,
          name NVARCHAR(100) NOT NULL CONSTRAINT UQ_fabric_types_name UNIQUE)
        """,
        """
        CREATE TABLE dbo.fabrics (
          id INT IDENTITY(1,1) CONSTRAINT PK_fabrics PRIMARY KEY,
          sku NVARCHAR(50) NOT NULL CONSTRAINT UQ_fabrics_sku UNIQUE,
          name NVARCHAR(150) NOT NULL,
          type_id INT NULL CONSTRAINT FK_fabrics_type REFERENCES dbo.fabric_types(id),
          default_sell_price BIGINT NULL,
          stock_qty BIGINT NOT NULL CONSTRAINT DF_fabrics_qty DEFAULT 0,
          reserved_qty BIGINT NOT NULL CONSTRAINT DF_fabrics_res DEFAULT 0,
          show_on_website BIT NOT NULL CONSTRAINT DF_fabrics_web DEFAULT 0,
          is_archived BIT NOT NULL CONSTRAINT DF_fabrics_arch DEFAULT 0,
          updated_at DATETIME2(0) NOT NULL CONSTRAINT DF_fabrics_updated DEFAULT SYSDATETIME())
        """,
        // Same definition as the shop system's migration 10.
        """
        CREATE VIEW dbo.v_website_fabrics AS
          SELECT f.id, f.sku, f.name, f.type_id, t.name AS type_name,
                 f.default_sell_price AS sell_price,
                 CAST(CASE WHEN f.stock_qty - f.reserved_qty > 0 THEN f.stock_qty - f.reserved_qty ELSE 0 END AS BIGINT) AS available_cm,
                 f.show_on_website, f.is_archived, f.updated_at
            FROM dbo.fabrics f
            LEFT JOIN dbo.fabric_types t ON t.id = f.type_id
        """,
    ];

    public static async Task EnsureAsync(AppDbContext db, ILogger logger, CancellationToken cancellationToken)
    {
        var exists = await db.Database
            .SqlQueryRaw<int>("SELECT CASE WHEN OBJECT_ID('dbo.fabrics') IS NULL AND OBJECT_ID('dbo.v_website_fabrics') IS NULL THEN 0 ELSE 1 END AS [Value]")
            .SingleAsync(cancellationToken);
        if (exists == 1) return;
        foreach (var batch in Batches)
            await db.Database.ExecuteSqlRawAsync(batch, cancellationToken);
        logger.LogWarning("Created a stand-in for the shop system's fabric tables (development only)");
    }
}

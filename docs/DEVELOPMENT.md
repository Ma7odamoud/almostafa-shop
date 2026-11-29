# Local development

## Prerequisites

- .NET SDK 10.0.1xx (`backend/global.json`)
- Node.js 22 + npm
- SQL Server 2025 — a local install (Express or Developer edition, instance name `SQL2025`) or
  `docker run -d -p 1433:1433 -e ACCEPT_EULA=Y -e MSSQL_SA_PASSWORD=Dev_Passw0rd mcr.microsoft.com/mssql/server:2025-latest`

## 1. Backend

```bash
cd backend
dotnet tool restore
```

The admin account is created on first start from these variables (use your own values):

```bash
export ADMIN_EMAIL=you@example.com
export ADMIN_PASSWORD='at-least-8-characters'
```

```bash
dotnet run --project src/AlMostafa.API --launch-profile http
```

In Development (`appsettings.Development.json`) the API:
- listens on `http://localhost:5080`,
- connects to `Server=localhost\SQL2025;Database=almostafa;Integrated Security=True;TrustServerCertificate=True`
  (Windows authentication) — for Docker use
  `Server=localhost,1433;Database=almostafa;User ID=sa;Password=Dev_Passw0rd;TrustServerCertificate=True`; override with the
  `ConnectionStrings__Database` environment variable or `dotnet user-secrets`,
- applies migrations automatically (and turns off `AUTO_CLOSE`, which SQL Server Express enables on new databases)
  and imports the sample fabrics from `backend/data/legacy/`,
- stores uploads in `backend/data/uploads/` (git-ignored),
- serves the API reference at `http://localhost:5080/docs`.

## 2. Frontend

```bash
cd frontend
npm ci
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000>. The admin area is at <http://localhost:3000/admin/login>.
All `/api/*` and `/uploads/*` requests are proxied to `API_INTERNAL_URL` by Next.js rewrites.

### SQL Server memory (catalogue requests take ~25 s)

If uncached catalogue requests take about 25 seconds and the API logs `Slow database command (25000 ms)`, SQL Server
is starved of memory: when the computer is low on free RAM, Windows shrinks SQL Server until it cannot give a query the
few MB it needs to sort, and the query waits out SQL Server's memory-grant timeout (~25 s) first. The wait type is
`RESOURCE_SEMAPHORE`. Reserve a floor for SQL Server (once, as an administrator of the instance):

```sql
EXEC sp_configure 'show advanced options', 1; RECONFIGURE;
EXEC sp_configure 'min server memory (MB)', 512; RECONFIGURE;
```

The first query afterwards may still be slow while SQL Server grows; later ones take milliseconds. Freeing RAM
(closing browsers or IDEs) helps too. Production servers in `deploy/` have enough memory for this not to happen.

## Tests and checks

```bash
cd backend
dotnet test
```

Integration tests create and drop a temporary database per test class. They connect to `localhost\SQL2025` with
Windows authentication unless `TEST_DATABASE` is set (a SQL Server connection string without `Database=`).

```bash
cd frontend
npm run lint
npm run typecheck
npm run build
```

## Changing the API contract

1. Change DTOs / endpoints in the backend and run `dotnet build` — this rewrites `backend/openapi/almostafa-api.json`.
2. Regenerate the TypeScript types:
   ```bash
   cd frontend
   npm run gen:api
   ```
3. Commit both files. CI fails if either is stale.

## Database migrations

After changing an entity or its configuration:

```bash
cd backend
dotnet ef migrations add <DescriptiveName> --project src/AlMostafa.Infrastructure --startup-project src/AlMostafa.API --output-dir Persistence/Migrations
```

Review the generated migration before committing — make sure it never drops a column or table that holds data
without an explicit data-migration step. CI fails if the model has changes without a migration.

## Environment variables

### Backend (ASP.NET Core configuration; `__` = section separator)

| Variable | Default | Purpose |
|---|---|---|
| `ConnectionStrings__Database` | — (**required**) | SQL Server connection string |
| `ADMIN_EMAIL` | — | Admin account to bootstrap (also `Admin__Email`) |
| `ADMIN_PASSWORD` | — | Its password. Updates the stored hash if changed; may be removed after first start (also `Admin__Password`) |
| `ASPNETCORE_ENVIRONMENT` | `Production` | `Development` enables the dev settings above |
| `ASPNETCORE_URLS` | `http://localhost:5000` | Listen address, e.g. `http://0.0.0.0:8080` on a server |
| `Database__MigrateOnStartup` | `false` (`true` in Development) | Apply pending migrations at startup |
| `Auth__CookieName` | `almostafa_session` | Session cookie name (keep in sync with the frontend) |
| `Auth__SecureCookies` | `true` outside Development | Mark cookies `Secure` |
| `Cors__AllowedOrigins__0` | none | Only needed if browsers call the API host directly |
| `ForwardedHeaders__KnownProxies__0` / `ForwardedHeaders__KnownNetworks__0` | loopback only | Proxies allowed to set `X-Forwarded-For` |
| `RateLimiting__GlobalPerMinute` / `LoginPerMinute` / `OrdersPerMinute` | 300 / 5 / 10 | Per-IP limits |
| `Media__MaxUploadBytes` | 20971520 | Photo upload size limit (photos are re-encoded to WebP ≤ 2000 px) |
| `Storage__UploadsPath` | `data/uploads` | Public photo directory (relative to the content root) |
| `Storage__OriginalsPath` | `data/originals` | Private directory for untouched uploads (never served) |
| `Database__SlowQueryMilliseconds` | `200` | Database commands slower than this are logged as warnings |
| `LegacyImport__DataPath` / `LegacyImport__UploadsPath` | empty | One-time import of the old JSON store / uploads |
| `Serilog__MinimumLevel__Default` | `Information` | Log level (JSON logs to stdout in Production) |

### Frontend

| Variable | Default | Purpose |
|---|---|---|
| `API_INTERNAL_URL` | `http://localhost:5080` | Backend URL as seen by the Next.js server. **Read at build time** (rewrites) and runtime. |
| `SESSION_COOKIE_NAME` | `almostafa_session` | Must match `Auth__CookieName` |
| `SITE_URL` | `http://localhost:3000` | Public address used in `robots.txt` and `sitemap.xml` |

The frontend holds no secrets and exposes no `NEXT_PUBLIC_*` variables.

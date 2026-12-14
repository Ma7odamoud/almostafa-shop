# Production deployment

> **Recommended path:** the ready-made single-server stack in [`deploy/`](../deploy) (Docker Compose: SQL Server,
> API, website and Caddy with automatic HTTPS, plus `backup.sh` / `restore.sh`). Step-by-step instructions:
> [LAUNCH.md](LAUNCH.md). The rest of this page explains the moving parts for custom setups.

## Free plans used during the trial: MonsterASP.NET (API + database) and Vercel (website)

The website and the shop system share **one** SQL Server database: the shop system owns the `dbo` schema, the
website owns the `web` schema (its migrations history is `web.__EFMigrationsHistory`) and reads shop fabrics only
through the view `dbo.v_website_fabrics` (created by the shop system's migration 10, so **update the shop system
first**). The website never writes to `dbo`.

**API on MonsterASP.NET** (IIS, Windows). Deployed by the manual workflow
[`.github/workflows/deploy-backend.yml`](../.github/workflows/deploy-backend.yml) (self-contained `win-x86` publish,
Web Deploy; uploaded photos in `data/` on the server are never deleted). Repository secrets:
`MONSTERASP_WEBSITE_NAME`, `MONSTERASP_SERVER`, `MONSTERASP_USERNAME`, `MONSTERASP_PASSWORD` (panel → site → Deploy →
WebDeploy). Settings are environment variables in the panel (Scripting → Environment variables, `__` for nesting,
then Restart application):

| Variable | Value |
|---|---|
| `ConnectionStrings__Database` | The same cloud database the shop system uses (`...;TrustServerCertificate=True`) |
| `Admin__Email`, `Admin__Password` | Website admin login (password ≥ 8 characters) |
| `Database__MigrateOnStartup` | `true` (creates/updates the `web` schema on start) |
| `Notifications__PublicSiteUrl` | The public website address (used in message links) |
| `Notifications__Smtp__Host` / `__Port` / `__User` / `__Password` / `__From` | `smtp.gmail.com` / `587` / Gmail address / Gmail **app password** / Gmail address |

HTTPS for the `*.runasp.net` address on the free plan is switched on by a support ticket after the first upload. The
free site sleeps when idle; the first request after a pause is slow.

**Website on Vercel** (Hobby). Import the repository with **Root Directory `frontend`** and set
`API_INTERNAL_URL` to the API address (e.g. `https://siteXXXX.runasp.net`) for Production and Preview. The browser
only talks to Vercel; Next.js forwards `/api/*` and `/uploads/*` to the API.

Known limit of this setup: the API sees Vercel's servers, not the customer, as the client IP, so the per-IP rate
limits are shared by all visitors. Acceptable for the trial; revisit with the paid plan at go-live.

## Topology

```
Internet ──HTTPS──► reverse proxy (Caddy / nginx / cloud LB)
                         │  overwrites X-Forwarded-For, terminates TLS
                         ▼
                   Next.js  (next start, :3000)  ──private network──►  ASP.NET Core API (:8080)  ──► SQL Server 2025
                                                                              │
                                                                              └─► uploads volume (persistent disk)
```

- Only the reverse proxy is public. Expose **only** Next.js through it; the API is reached by Next.js over the private network.
- Run **one** API instance while uploads use local disk (or mount a shared volume). For several instances, implement
  `IFileStorage` for object storage (S3 / Cloudflare R2 / Azure Blob); sessions are already shared through the database.

## Reverse proxy requirement: client IP

Next.js rewrites forward whatever `X-Forwarded-For` the client sent and do not add the client's IP. Rate limiting is
per client IP, so **the edge proxy must overwrite the header** with the real address. The API trusts only the
right-most entry from a known proxy (by default the loopback address, i.e. Next.js on the same host).

nginx:

```nginx
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;   # overwrite, never append the client's value
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

Caddy (`reverse_proxy` sets `X-Forwarded-For` from the real peer by default and ignores untrusted client values):

```
shop.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

If Next.js and the API run on different hosts/containers, add the Next.js address to
`ForwardedHeaders__KnownProxies__0` (or its subnet to `ForwardedHeaders__KnownNetworks__0`) on the API.

## Backend

```bash
cd backend
dotnet publish src/AlMostafa.API -c Release -o /srv/almostafa/api
```

Run with (example values — keep real ones in your secret store, not in files in git):

```bash
ASPNETCORE_ENVIRONMENT=Production \
ASPNETCORE_URLS=http://0.0.0.0:8080 \
ConnectionStrings__Database='Host=db;Database=almostafa;Username=almostafa_app;Password=<secret>' \
ADMIN_EMAIL=<owner email> ADMIN_PASSWORD=<owner password> \
Storage__UploadsPath=/var/lib/almostafa/uploads \
dotnet /srv/almostafa/api/AlMostafa.API.dll
```

- Use a database role that owns only this database. Production defaults: secure cookies, HSTS, JSON logs on stdout,
  no OpenAPI UI.
- **Data Protection keys** (which encrypt the session cookie and antiforgery tokens) are stored in the
  `data_protection_keys` table, so sessions survive restarts and are shared by all API instances. Treat database
  backups as sensitive for that reason.
- Health check for the orchestrator / load balancer: `GET /health`.

## Frontend

```bash
cd frontend
npm ci
API_INTERNAL_URL=http://api.internal:8080 npm run build
API_INTERNAL_URL=http://api.internal:8080 npm run start
```

`API_INTERNAL_URL` must be set **at build time** (it is compiled into the rewrites) and at runtime (used by `proxy.ts`
and server components).

## Database migration process

Never let a production deployment change the schema implicitly. Recommended flow per release:

1. Generate an idempotent SQL script from the migrations in the release:
   ```bash
   cd backend
   dotnet tool restore
   dotnet ef migrations script --idempotent --project src/AlMostafa.Infrastructure --startup-project src/AlMostafa.API -o migrate.sql
   ```
2. Review it, **back up the database** (`BACKUP DATABASE`, or `deploy/backup.sh`), then apply it:
   ```bash
   sqlcmd -C -S <server> -U <user> -P <password> -d almostafa -b -i migrate.sql
   ```
   The script is wrapped in a transaction per migration and is safe to re-run.
3. Deploy the new API version.

Alternatively set `Database__MigrateOnStartup=true` for a single-instance deployment; pending migrations are then
applied when the API starts.

## Migrating the existing production data

The previous version stored data on the web server's disk: `data/fabrics.json`, `data/orders.json` and photos in
`public/uploads/`. Nothing below deletes or modifies those files.

1. Back up the old `data/` and `public/uploads/` directories.
2. Copy them somewhere the API can read, e.g. `/srv/almostafa/legacy/data` and `/srv/almostafa/legacy/uploads`.
3. Start the API once with:
   ```bash
   LegacyImport__DataPath=/srv/almostafa/legacy/data
   LegacyImport__UploadsPath=/srv/almostafa/legacy/uploads
   ```
   - fabrics are imported if the `fabrics` table is empty (ids such as `fab-001`, order and hidden flags preserved),
   - orders are imported by id (re-running never duplicates them; legacy status `demo-pending` becomes `pending`),
   - photos are copied into `Storage__UploadsPath` without overwriting, so stored `/uploads/...` URLs keep working,
   - every skipped record is logged with the reason.
4. Check the log lines `Imported N of M legacy fabrics` / `Imported N legacy orders`, verify the admin panel, then
   remove the two `LegacyImport__*` variables.

The admin keeps logging in with the same `ADMIN_EMAIL` / `ADMIN_PASSWORD`; the password must be at least 8 characters.
Existing browser sessions from the old JWT cookie are not carried over — the admin signs in once after the switch.

## Backups

Back up together and on the same schedule: the SQL Server database (`BACKUP DATABASE`) and the uploads directory.

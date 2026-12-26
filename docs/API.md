# API reference

Base path: `/api/v1`. JSON uses camelCase. Errors are Problem Details (see [ARCHITECTURE.md](ARCHITECTURE.md#error-contract)).
The machine-readable contract is [`backend/openapi/almostafa-api.json`](../backend/openapi/almostafa-api.json)
(OpenAPI 3.1, regenerated on every backend build). In Development an interactive reference is served at
`http://localhost:5080/docs` and the raw document at `/openapi/v1.json`.

## Public

| Method | Path | Description | Success |
|---|---|---|---|
| GET | `/fabrics` | Fabrics listed on the website as card-sized summaries (`FabricSummaryDto`). A fabric is listed when it is linked to a shop-system fabric that has "show on website" on and is not archived. Price, stock and category come from the shop system (view `dbo.v_website_fabrics`). Also used for search suggestions with `pageSize=6`. Query: `search`, `colors[]`, `patterns[]`, `materials[]`, `categories[]` (repeat the key for several values; categories are `type-{id}` or `other`), `sort` = `default`\|`newest`\|`name`\|`priceAsc`\|`priceDesc`, `page` (≥1), `pageSize` (1–100, default 24) | 200 `PagedResult<FabricSummaryDto>` |
| GET | `/fabrics/facets` | Distinct colour / pattern / material / category values among listed fabrics | 200 `FabricFacetsDto` |
| GET | `/fabrics/{id}` | One listed fabric (full details) | 200 `FabricDto`, 404 |
| GET | `/fabrics/{id}/similar` | Up to `limit` (default 4, max 12) listed fabrics ranked by same category, material, colour, pattern | 200 `FabricSummaryDto[]`, 404 |
| POST | `/fabrics/{id}/notify-me` | Ask to be told when a sold-out fabric is back. Body `{ phone, email?, consent }`; `consent` must be true; `email` is required while the channel is e-mail. Rate-limited. | 200 `{ channel, alreadyWaiting }`, 400 `consent_required`\|`email_required`\|`invalid_email`\|`invalid_phone`, 404, 409 `in_stock` |
| POST | `/notify/unsubscribe?token=` | Cancel a back-in-stock request with the token from the message link. | 200 `{ fabricNameAr, fabricNameEn }`, 404 |
| GET | `/orders/options` | Delivery governorates (`cairo`, `giza`) and payment methods (`cod`, `wallet`, `card`) with Arabic/English labels | 200 `CheckoutOptionsDto` |
| POST | `/orders` | Place an order. Body: `{ items: [{ fabricId, meters }], name, phone, email?, governorate, area, address, paymentMethod }`. `phone` must be an Egyptian mobile (010/011/012/015; Arabic digits and +20 accepted) and is stored as `+201XXXXXXXXX`. Prices and total are computed by the server from the shop system's price; delivery fee is confirmed by phone. The meters are checked against the shop's available stock (reserving them is phase 4). Send header `Idempotency-Key` (e.g. a UUID per checkout attempt): repeating it returns the original order with 200 instead of creating another. Rate-limited. | 201 `{ orderId, total, createdAt }` (200 on repeat), 400, 409 `fabric_unavailable`\|`fabric_sold_out`\|`not_enough_stock`, 429 |

**Stock on the website.** `availability` is `available` or `sold_out`. `remainingMeters` is set only when fewer than
10 m are available (the site then shows "only X m left"); at 10 m or more only "available" is shown, so the exact
stock is never published. `pricePerMeter` 0 means "price on request".

`PagedResult<T>` = `{ items: T[], page, pageSize, totalCount, totalPages }`.

All public `GET`s above are served from an in-memory cache that expires after 5 seconds (so a sale in the shop shows on the site within seconds) and is cleared immediately whenever an admin changes a fabric (see [PERFORMANCE.md](PERFORMANCE.md#5-caching)).

## Authentication

| Method | Path | Description | Success |
|---|---|---|---|
| POST | `/auth/login` | `{ email, password }`. Sets the HttpOnly session cookie. Rate-limited. | 204, 400, 401 `invalid_credentials`, 429 |
| POST | `/auth/logout` | Clears the session. | 204 |
| GET | `/auth/me` | Current user `{ email, roles }`. | 200, 401 |
| GET | `/auth/csrf` | Antiforgery token `{ token, headerName }` for admin mutations. Admin only. | 200, 401 |

## Admin (role `Admin`; mutations require header `X-XSRF-TOKEN`)

| Method | Path | Description | Success |
|---|---|---|---|
| GET | `/admin/fabrics` | All website fabrics, linked or not, with the shop-system data (`system`), `listed` and `waitingForStock`. Listed shop fabrics without a website row get one automatically (id `sys-{shopId}`). | 200 `PagedResult<AdminFabricDto>` |
| GET | `/admin/fabrics/{id}` | One fabric. | 200, 404 |
| PUT | `/admin/fabrics/{id}/display` | Replace the display fields only. Body `UpdateFabricDisplayRequest` (below). | 200, 400, 404 |
| PUT | `/admin/fabrics/{id}/link` | `{ systemFabricId: number \| null }`: link to a shop-system fabric (or unlink). An automatic `sys-` row without photos for that shop fabric gives way and its waiting requests move over. | 200, 404, 409 |
| DELETE | `/admin/fabrics/{id}` | Delete. Refused while the fabric is listed (hide it from the shop system first). Past orders keep their snapshots. | 204, 404, 409 |
| GET | `/admin/system-fabrics?search=` | Shop-system fabrics to link to (no cost price). | 200 `SystemFabricDto[]` |
| GET | `/admin/back-in-stock` | Waiting back-in-stock requests grouped by fabric, with a WhatsApp link per customer. | 200 `BackInStockFabricDto[]` |
| GET / PUT | `/admin/notification-settings` | `{ channel: "email" \| "whatsapp" }`. WhatsApp can be chosen only when `Notifications:WhatsApp` is configured. | 200, 400 |
| GET | `/admin/orders` | Orders newest first. Query `page`, `pageSize`. | 200 `PagedResult<OrderDto>` |
| POST | `/admin/uploads` | `multipart/form-data`, field `file`. JPEG/PNG/WebP up to `Media:MaxUploadBytes` (20 MB). Stored as WebP, max 2000 px, rotated upright, metadata removed. | 201 `{ url: "/uploads/<hex>.webp" }`, 413, 415 |

`UpdateFabricDisplayRequest` (stock, category and visibility come from the shop system; `websitePricePerMeter` optionally overrides the shop system's price on the website):

```json
{
  "nameAr": "صوف", "nameEn": "Wool",            // at least one required, ≤ 200
  "descriptionAr": "", "descriptionEn": "",       // ≤ 4000
  "color": "navy", "colorLabel": { "ar": "كحلي", "en": "Navy" },
  "material": "wool", "materialLabel": { "ar": "صوف", "en": "Wool" },
  "pattern": "plain",                             // plain | checks | stripes | other (label is server-owned)
  "photos": [{ "src": "/uploads/abc.jpg", "alt": "…" }],   // ≤ 12, site-relative paths only
  "websitePricePerMeter": 300,                    // optional EGP/m override (0–1,000,000); null uses shop system price
  // Optional specifications — shown on the product page only when filled in:
  "compositionAr": "", "compositionEn": "100% Wool, Super 120s",
  "widthCm": 150,                                 // 50–400
  "weightGsm": 260,                               // grams per metre, 50–1500
  "season": "autumn-winter",                      // all-season | spring-summer | autumn-winter
  "careAr": "", "careEn": "Dry clean only"
}
```

## Other

| Path | Description |
|---|---|
| `GET /health` | Liveness + database check (`Healthy` / `Unhealthy`). |
| `GET /uploads/{file}` | Uploaded photos (immutable, long-cached). |

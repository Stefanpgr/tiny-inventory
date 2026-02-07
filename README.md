# Tiny Inventory

A small full-stack inventory management system. Tracks stores and the products they carry, with filtering, pagination, and per-store analytics.

---

## Run Instructions

### Docker (recommended)

```bash
docker compose up --build -d
```

This builds two independent containers (`tiny-inventory-server:latest` and `tiny-inventory-web:latest`).

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000/api

The API URL is baked into the frontend at build time through the `VITE_API_URL` build arg in `docker-compose.yml`.

### Local Development

```bash
# Terminal 1 - backend
cd server && npm install && npm run dev

# Terminal 2 - frontend
cd web && npm install && npm run dev
```

The frontend dev server proxies `/api` requests to the backend automatically.

### Tests

```bash
cd server && npm test   # 19 API integration tests
cd web && npm test       # Component tests
```

---

## API Sketch

```
GET|POST           /api/stores              # List (with stats) / Create { name, address }
GET|PUT|DELETE     /api/stores/:id          # Read / Update / Delete (cascades products)
GET                /api/stores/:id/stats    # Aggregated metrics (non-trivial)

GET    /api/products?page=1&pageSize=20&category=Food&minPrice=5&maxPrice=50&minStock=10&search=milk
POST   /api/stores/:storeId/products        # Create product { name, category, price, quantity }
GET|PUT|DELETE     /api/products/:id        # Read / Update / Delete
```

### Store Stats: `GET /stores/:id/stats`

This endpoint computes aggregations server-side rather than fetching raw rows:

- **totalProducts**: count of products in the store
- **totalInventoryValue**: `SUM(price * quantity)` across all products
- **averagePrice**: `AVG(price)` rounded to 2 decimals
- **categoryBreakdown**: per-category count and total value via `GROUP BY`
- **lowStockProducts**: products with `quantity < 10` as an early warning

All of this is done in SQL, not by iterating on the client.

---

## Decisions & Trade-offs

### Backend: Fastify + Drizzle ORM + SQLite

| Decision | Why |
|---|---|
| **Fastify** over Express | Great TypeScript support out of the box, roughly 2x faster, and has native schema validation hooks. |
| **Drizzle ORM** over Prisma/Knex | Type-safe queries inferred from the schema. No codegen step, very thin runtime, and the SQL-like API made writing the aggregation queries straightforward. |
| **SQLite** over Postgres | Zero infrastructure, just a file. Perfectly adequate for this scope. Since everything goes through Drizzle, swapping to Postgres later would just mean changing the driver and connection string. |
| **Zod** for validation | TypeScript-native validation that gives you structured error details (field + message). Makes it easy to share validation logic across routes. |
| **Offset pagination** | Simpler than cursor-based and fine for this dataset size. Cursor-based would scale better (no row skipping), but that felt like overkill here. |

### Frontend: React + Vite + shadcn/ui + TanStack Query

| Decision | Why |
|---|---|
| **shadcn/ui** over MUI/Ant Design | You copy the components into your project, so there's no extra bundle overhead from a big component library. Full control over the markup. |
| **TanStack Query** | Handles caching, deduplication, and loading/error states out of the box. Removes a lot of `useEffect` + `useState` boilerplate for data fetching. |
| **Sonner** for toasts | Lightweight and works with almost no setup. |
| **Tailwind CSS** | Utility-first, so styles live right next to the components. No separate CSS files to manage. |

### Data Modeling

- **Categories are a fixed enum.** There are 8 options. This simplifies the filter UI and lets both client and server validate against the same set. It's less flexible than free-text, but for a controlled inventory system it makes more sense.
- **CASCADE on delete.** Deleting a store removes its products too. Avoids orphaned records. In production I'd probably use soft deletes instead.
- **Price stored as `REAL`.** SQLite doesn't have a proper DECIMAL type. For anything touching real money, I'd move to Postgres `NUMERIC` or store values as cents (integers).

### Architecture

- **`buildApp()` factory.** App construction is separate from `app.listen()`. This lets tests call `app.inject()` directly against an in-memory SQLite database, no port binding needed.
- **Consistent error shape.** Every error returns `{ error, message, statusCode, details? }`. The frontend has an `ApiError` class that parses this and can show field-level validation messages.

---

## Testing Approach

### Backend (19 integration tests)

All tests use Fastify's `app.inject()` with an in-memory SQLite database. No network calls, no ports, fully isolated:

- **CRUD coverage** for both stores and products (create, read, update, delete)
- **Validation edge cases** like empty bodies, invalid fields, and missing required fields
- **Aggregation correctness** on the stats endpoint: counts, inventory values, category breakdowns, low-stock alerts
- **Filtering and pagination**: category, price range, stock level filters, page size limits
- **Error handling**: 404s for missing resources, 400s for bad input

I went with integration tests at the HTTP level because they give the most confidence per test. Each one exercises the full request > validation > query > response pipeline. Unit tests on individual helpers would add coverage, but the return on effort is lower for a project this size.

### Frontend

Component tests with Vitest + React Testing Library. Mostly sanity checks that things render and respond to clicks. If I had more time I'd add coverage for the filter/search flow and form validation states.

---

## If I Had More Time

- **Sortable columns and bulk actions.** Click a table header to sort by name/price/quantity, and multi-select products for bulk delete or category reassignment.
- **Observability and API docs.** Structured logging with pino, request ID tracing, and auto-generated OpenAPI spec from the Zod schemas via `@fastify/swagger`.
- **E2E tests.** Playwright covering the full store list > detail > edit flow, plus optimistic mutations for snappier UI feedback.

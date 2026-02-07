import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { buildApp } from "../app.js";
import type { FastifyInstance } from "fastify";

let app: FastifyInstance;

beforeAll(async () => {
  app = await buildApp({ dbPath: ":memory:", logger: false });
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

// ─── Health ──────────────────────────────────────────────────────────────────
describe("Health Check", () => {
  it("GET /api/health returns ok", async () => {
    const res = await app.inject({ method: "GET", url: "/api/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toHaveProperty("status", "ok");
  });
});

// ─── Stores CRUD ─────────────────────────────────────────────────────────────
describe("Stores API", () => {
  it("GET /api/stores returns seeded stores with summary stats", async () => {
    const res = await app.inject({ method: "GET", url: "/api/stores" });
    expect(res.statusCode).toBe(200);
    const stores = res.json();
    expect(stores).toHaveLength(3);
    // Summary stats from subqueries
    expect(stores[0]).toHaveProperty("productCount");
    expect(stores[0]).toHaveProperty("totalInventoryValue");
  });

  it("POST /api/stores validates required fields", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/stores",
      payload: { name: "" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toHaveProperty("error", "Validation Error");
    expect(res.json().details.length).toBeGreaterThan(0);
  });

  it("POST /api/stores creates a new store", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/stores",
      payload: { name: "Test Store", address: "123 Test St" },
    });
    expect(res.statusCode).toBe(201);
    const store = res.json();
    expect(store.name).toBe("Test Store");
    expect(store).toHaveProperty("id");
  });

  it("GET /api/stores/:id returns 404 for non-existent store", async () => {
    const res = await app.inject({ method: "GET", url: "/api/stores/999" });
    expect(res.statusCode).toBe(404);
  });

  it("PUT /api/stores/:id updates a store", async () => {
    const res = await app.inject({
      method: "PUT",
      url: "/api/stores/1",
      payload: { name: "Updated Electronics" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().name).toBe("Updated Electronics");
  });

  it("PUT /api/stores/:id rejects empty body", async () => {
    const res = await app.inject({
      method: "PUT",
      url: "/api/stores/1",
      payload: {},
    });
    expect(res.statusCode).toBe(400);
  });

  it("DELETE /api/stores/:id deletes a store", async () => {
    // Create a throw-away store
    const create = await app.inject({
      method: "POST",
      url: "/api/stores",
      payload: { name: "To Delete", address: "Nowhere" },
    });
    const id = create.json().id;

    const res = await app.inject({ method: "DELETE", url: `/api/stores/${id}` });
    expect(res.statusCode).toBe(204);

    // Confirm deleted
    const get = await app.inject({ method: "GET", url: `/api/stores/${id}` });
    expect(get.statusCode).toBe(404);
  });
});

// ─── Store Stats (non-trivial aggregation) ───────────────────────────────────
describe("Store Stats API", () => {
  it("GET /api/stores/1/stats returns aggregated metrics", async () => {
    const res = await app.inject({ method: "GET", url: "/api/stores/1/stats" });
    expect(res.statusCode).toBe(200);

    const stats = res.json();
    expect(stats).toHaveProperty("totalProducts");
    expect(stats).toHaveProperty("totalInventoryValue");
    expect(stats).toHaveProperty("averagePrice");
    expect(stats).toHaveProperty("categoryBreakdown");
    expect(stats).toHaveProperty("lowStockProducts");

    expect(stats.totalProducts).toBeGreaterThan(0);
    expect(stats.totalInventoryValue).toBeGreaterThan(0);
    expect(Array.isArray(stats.categoryBreakdown)).toBe(true);
    expect(Array.isArray(stats.lowStockProducts)).toBe(true);

    // Category breakdown should have at least one entry
    expect(stats.categoryBreakdown.length).toBeGreaterThan(0);
    expect(stats.categoryBreakdown[0]).toHaveProperty("category");
    expect(stats.categoryBreakdown[0]).toHaveProperty("count");
    expect(stats.categoryBreakdown[0]).toHaveProperty("totalValue");
  });

  it("returns 404 for non-existent store", async () => {
    const res = await app.inject({ method: "GET", url: "/api/stores/999/stats" });
    expect(res.statusCode).toBe(404);
  });
});

// ─── Products CRUD + Filtering ───────────────────────────────────────────────
describe("Products API", () => {
  it("GET /api/products returns paginated products", async () => {
    const res = await app.inject({ method: "GET", url: "/api/products" });
    expect(res.statusCode).toBe(200);

    const data = res.json();
    expect(data).toHaveProperty("items");
    expect(data).toHaveProperty("pagination");
    expect(data.pagination).toHaveProperty("page", 1);
    expect(data.pagination).toHaveProperty("total");
    expect(data.pagination).toHaveProperty("totalPages");
    expect(data.items.length).toBeGreaterThan(0);
    // Each item should include storeName from the JOIN
    expect(data.items[0]).toHaveProperty("storeName");
  });

  it("filters by category", async () => {
    const res = await app.inject({ method: "GET", url: "/api/products?category=Food" });
    expect(res.statusCode).toBe(200);
    const data = res.json();
    for (const item of data.items) {
      expect(item.category).toBe("Food");
    }
  });

  it("filters by price range", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/products?minPrice=10&maxPrice=50",
    });
    expect(res.statusCode).toBe(200);
    const data = res.json();
    for (const item of data.items) {
      expect(item.price).toBeGreaterThanOrEqual(10);
      expect(item.price).toBeLessThanOrEqual(50);
    }
  });

  it("filters by minimum stock", async () => {
    const res = await app.inject({ method: "GET", url: "/api/products?minStock=100" });
    expect(res.statusCode).toBe(200);
    const data = res.json();
    for (const item of data.items) {
      expect(item.quantity).toBeGreaterThanOrEqual(100);
    }
  });

  it("respects pageSize", async () => {
    const res = await app.inject({ method: "GET", url: "/api/products?pageSize=3" });
    expect(res.statusCode).toBe(200);
    const data = res.json();
    expect(data.items.length).toBeLessThanOrEqual(3);
    expect(data.pagination.pageSize).toBe(3);
  });

  it("POST /stores/:storeId/products validates input", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/stores/1/products",
      payload: { name: "", price: -1, quantity: -5, category: "Invalid" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().details.length).toBeGreaterThan(0);
  });

  it("POST /stores/:storeId/products creates a product", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/stores/1/products",
      payload: { name: "Test Product", category: "Electronics", price: 9.99, quantity: 10 },
    });
    expect(res.statusCode).toBe(201);
    const product = res.json();
    expect(product.name).toBe("Test Product");
    expect(product.storeId).toBe(1);
  });

  it("PUT /products/:id updates a product", async () => {
    const res = await app.inject({
      method: "PUT",
      url: "/api/products/1",
      payload: { quantity: 999 },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().quantity).toBe(999);
  });

  it("DELETE /products/:id deletes a product", async () => {
    // Create then delete
    const create = await app.inject({
      method: "POST",
      url: "/api/stores/1/products",
      payload: { name: "Ephemeral", category: "Toys", price: 1.0, quantity: 1 },
    });
    const id = create.json().id;

    const res = await app.inject({ method: "DELETE", url: `/api/products/${id}` });
    expect(res.statusCode).toBe(204);

    const get = await app.inject({ method: "GET", url: `/api/products/${id}` });
    expect(get.statusCode).toBe(404);
  });
});

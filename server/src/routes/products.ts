import type { FastifyInstance } from "fastify";
import { eq, and, gte, lte, like, count, sql } from "drizzle-orm";
import type { DB } from "../db/index.js";
import { stores, products } from "../db/schema.js";
import {
  createProductSchema,
  updateProductSchema,
  productFilterSchema,
} from "../schemas/product.js";
import { idParamSchema, storeIdParamSchema } from "../schemas/common.js";

function validationError(issues: { path: (string | number)[]; message: string }[]) {
  return {
    error: "Validation Error",
    message: "Invalid request body",
    statusCode: 400,
    details: issues.map((i) => ({ field: i.path.join("."), message: i.message })),
  };
}

function notFound(entity: string, id: number) {
  return { error: "Not Found", message: `${entity} with id ${id} not found`, statusCode: 404 };
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Partial<T>;
}

export function productRoutes(db: DB) {
  return async function (app: FastifyInstance) {

    app.get("/products", async (request, reply) => {
      const parsed = productFilterSchema.safeParse(request.query);
      if (!parsed.success) {
        return reply.status(400).send({
          error: "Validation Error",
          message: "Invalid query parameters",
          statusCode: 400,
          details: parsed.error.issues.map((i) => ({
            field: i.path.join("."),
            message: i.message,
          })),
        });
      }

      const { page, pageSize, category, minPrice, maxPrice, minStock, search, storeId } =
        parsed.data;

      const conditions = [];
      if (category) conditions.push(eq(products.category, category));
      if (minPrice !== undefined) conditions.push(gte(products.price, minPrice));
      if (maxPrice !== undefined) conditions.push(lte(products.price, maxPrice));
      if (minStock !== undefined) conditions.push(gte(products.quantity, minStock));
      if (storeId) conditions.push(eq(products.storeId, storeId));
      if (search) conditions.push(like(products.name, `%${search}%`));

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      const [{ total }] = await db.select({ total: count() }).from(products).where(where);

      const items = await db
        .select({
          id: products.id,
          storeId: products.storeId,
          name: products.name,
          category: products.category,
          price: products.price,
          quantity: products.quantity,
          createdAt: products.createdAt,
          storeName: stores.name,
        })
        .from(products)
        .leftJoin(stores, eq(products.storeId, stores.id))
        .where(where)
        .limit(pageSize)
        .offset((page - 1) * pageSize)
        .orderBy(products.name);

      return {
        items,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      };
    });

    app.post("/stores/:storeId/products", async (request, reply) => {
      const params = storeIdParamSchema.safeParse(request.params);
      if (!params.success)
        return reply
          .status(400)
          .send({ error: "Bad Request", message: "Invalid store ID", statusCode: 400 });

      const storeResult = await db.select().from(stores).where(eq(stores.id, params.data.storeId));
      if (storeResult.length === 0)
        return reply.status(404).send(notFound("Store", params.data.storeId));

      const parsed = createProductSchema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send(validationError(parsed.error.issues));

      const [product] = await db
        .insert(products)
        .values({ ...parsed.data, storeId: params.data.storeId })
        .returning();

      return reply.status(201).send(product);
    });

    app.get("/products/:id", async (request, reply) => {
      const params = idParamSchema.safeParse(request.params);
      if (!params.success)
        return reply
          .status(400)
          .send({ error: "Bad Request", message: "Invalid product ID", statusCode: 400 });

      const result = await db
        .select({
          id: products.id,
          storeId: products.storeId,
          name: products.name,
          category: products.category,
          price: products.price,
          quantity: products.quantity,
          createdAt: products.createdAt,
          storeName: stores.name,
        })
        .from(products)
        .leftJoin(stores, eq(products.storeId, stores.id))
        .where(eq(products.id, params.data.id));

      if (result.length === 0) return reply.status(404).send(notFound("Product", params.data.id));
      return result[0];
    });

    app.put("/products/:id", async (request, reply) => {
      const params = idParamSchema.safeParse(request.params);
      if (!params.success)
        return reply
          .status(400)
          .send({ error: "Bad Request", message: "Invalid product ID", statusCode: 400 });

      const parsed = updateProductSchema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send(validationError(parsed.error.issues));

      const updateData = stripUndefined(parsed.data);
      if (Object.keys(updateData).length === 0)
        return reply
          .status(400)
          .send({
            error: "Validation Error",
            message: "At least one field must be provided",
            statusCode: 400,
          });

      const result = await db
        .update(products)
        .set(updateData)
        .where(eq(products.id, params.data.id))
        .returning();
      if (result.length === 0) return reply.status(404).send(notFound("Product", params.data.id));
      return result[0];
    });

    app.delete("/products/:id", async (request, reply) => {
      const params = idParamSchema.safeParse(request.params);
      if (!params.success)
        return reply
          .status(400)
          .send({ error: "Bad Request", message: "Invalid product ID", statusCode: 400 });

      const result = await db.delete(products).where(eq(products.id, params.data.id)).returning();
      if (result.length === 0) return reply.status(404).send(notFound("Product", params.data.id));
      return reply.status(204).send();
    });
  };
}

import type { FastifyInstance } from "fastify";
import { eq, sql, and, lt, count } from "drizzle-orm";
import type { DB } from "../db/index.js";
import { stores, products } from "../db/schema.js";
import { createStoreSchema, updateStoreSchema } from "../schemas/store.js";
import { idParamSchema } from "../schemas/common.js";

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

export function storeRoutes(db: DB) {
  return async function (app: FastifyInstance) {
    app.get('/stores', async () => {
      return await db
        .select({
          id: stores.id,
          name: stores.name,
          address: stores.address,
          createdAt: stores.createdAt,
          productCount: sql<number>`(SELECT COUNT(*) FROM products WHERE store_id = ${stores.id})`,
          totalInventoryValue: sql<number>`(SELECT COALESCE(SUM(price * quantity), 0) FROM products WHERE store_id = ${stores.id})`,
        })
        .from(stores)
        .orderBy(stores.name)
    })

    app.post('/stores', async (request, reply) => {
      const parsed = createStoreSchema.safeParse(request.body)
      if (!parsed.success) return reply.status(400).send(validationError(parsed.error.issues))

      const [store] = await db.insert(stores).values(parsed.data).returning()
      return reply.status(201).send(store)
    })

    app.get('/stores/:id', async (request, reply) => {
      const params = idParamSchema.safeParse(request.params)
      if (!params.success)
        return reply.status(400).send({ error: 'Bad Request', message: 'Invalid store ID', statusCode: 400 })

      const result = await db.select().from(stores).where(eq(stores.id, params.data.id))
      if (result.length === 0) return reply.status(404).send(notFound('Store', params.data.id))
      return result[0]
    })

    app.put('/stores/:id', async (request, reply) => {
      const params = idParamSchema.safeParse(request.params)
      if (!params.success)
        return reply.status(400).send({ error: 'Bad Request', message: 'Invalid store ID', statusCode: 400 })

      const parsed = updateStoreSchema.safeParse(request.body)
      if (!parsed.success) return reply.status(400).send(validationError(parsed.error.issues))

      const updateData = stripUndefined(parsed.data)
      if (Object.keys(updateData).length === 0)
        return reply
          .status(400)
          .send({ error: 'Validation Error', message: 'At least one field must be provided', statusCode: 400 })

      const result = await db.update(stores).set(updateData).where(eq(stores.id, params.data.id)).returning()
      if (result.length === 0) return reply.status(404).send(notFound('Store', params.data.id))
      return result[0]
    })

    app.delete('/stores/:id', async (request, reply) => {
      const params = idParamSchema.safeParse(request.params)
      if (!params.success)
        return reply.status(400).send({ error: 'Bad Request', message: 'Invalid store ID', statusCode: 400 })

      const result = await db.delete(stores).where(eq(stores.id, params.data.id)).returning()
      if (result.length === 0) return reply.status(404).send(notFound('Store', params.data.id))
      return reply.status(204).send()
    })

    app.get('/stores/:id/stats', async (request, reply) => {
      const params = idParamSchema.safeParse(request.params)
      if (!params.success)
        return reply.status(400).send({ error: 'Bad Request', message: 'Invalid store ID', statusCode: 400 })

      const storeId = params.data.id

      const storeResult = await db.select().from(stores).where(eq(stores.id, storeId))
      if (storeResult.length === 0) return reply.status(404).send(notFound('Store', storeId))

      const [summary] = await db
        .select({
          totalProducts: count(),
          totalInventoryValue: sql<number>`COALESCE(SUM(${products.price} * ${products.quantity}), 0)`,
          averagePrice: sql<number>`ROUND(COALESCE(AVG(${products.price}), 0), 2)`,
        })
        .from(products)
        .where(eq(products.storeId, storeId))

      const categoryBreakdown = await db
        .select({
          category: products.category,
          count: count(),
          totalValue: sql<number>`SUM(${products.price} * ${products.quantity})`,
        })
        .from(products)
        .where(eq(products.storeId, storeId))
        .groupBy(products.category)

      // Low-stock alerts (quantity < 10)
      const lowStockProducts = await db
        .select({
          id: products.id,
          name: products.name,
          quantity: products.quantity,
          price: products.price,
        })
        .from(products)
        .where(and(eq(products.storeId, storeId), lt(products.quantity, 10)))

      return {
        storeId,
        storeName: storeResult[0].name,
        totalProducts: summary.totalProducts,
        totalInventoryValue: summary.totalInventoryValue,
        averagePrice: summary.averagePrice,
        categoryBreakdown,
        lowStockProducts,
      }
    })
  }
}

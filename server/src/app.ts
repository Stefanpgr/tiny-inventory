import Fastify, { type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import { createDatabase } from "./db/index.js";
import { seedDatabase } from "./db/seed.js";
import { storeRoutes } from "./routes/stores.js";
import { productRoutes } from "./routes/products.js";

export interface AppOptions {
  dbPath?: string;
  logger?: boolean;
}

export async function buildApp(options: AppOptions = {}): Promise<FastifyInstance> {
  const { dbPath, logger = true } = options;

  const app = Fastify({ logger });

  // CORS — allow all origins in dev; tighten in production
  await app.register(cors, { origin: true });

  const { db, close } = createDatabase(dbPath);
  app.addHook("onClose", () => close());

  // Seed data on first run
  await seedDatabase(db);

  await app.register(storeRoutes(db), { prefix: "/api" });
  await app.register(productRoutes(db), { prefix: "/api" });

  app.get("/api/health", async () => ({
    status: "ok",
    timestamp: new Date().toISOString(),
  }));

  app.setErrorHandler((error, _request, reply) => {
    const statusCode = error.statusCode || 500;
    app.log.error(error);
    reply.status(statusCode).send({
      error: statusCode >= 500 ? "Internal Server Error" : error.name || "Error",
      message: statusCode >= 500 ? "An unexpected error occurred" : error.message,
      statusCode,
    });
  });

  return app;
}

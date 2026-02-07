import { buildApp } from "./app.js";

const start = async () => {
  const app = await buildApp();

  const host = process.env.HOST || "0.0.0.0";
  const port = parseInt(process.env.PORT || "8000", 10);

  try {
    await app.listen({ host, port });
    console.log(`🚀 Server running at http://${host}:${port}`);
    console.log(`📚 API available at http://${host}:${port}/api`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();

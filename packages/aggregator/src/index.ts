import { serve } from "bun";

import { env } from "./config/env";
import { migrate } from "./database/migrate";

async function main() {
  // Ensure the database is ready before either service starts.
  await migrate();

  const { default: app } = await import("./api");
  const { startIndexer } = await import("./ingestion/indexer");

  // Start the HTTP API.
  serve({
    fetch: app.fetch,
    hostname: "0.0.0.0",
    port: env.PORT,
  });

  console.log(
    `API is running on http://localhost:${env.PORT}${env.API_BASE_PATH}`,
  );

  // Start Jetstream in the background.
  void startIndexer().catch((error) => {
    console.error("Indexer crashed:", error);
    process.exitCode = 1;
  });
}

main().catch((error) => {
  console.error("Failed to start aggregator:", error);
  process.exitCode = 1;
});

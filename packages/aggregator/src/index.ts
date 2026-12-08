import { serve } from "bun";

import { migrate } from "./database/migrate";

async function main() {
  // Ensure the database is ready before either service starts.
  await migrate();

  const { default: app } = await import("./api");
  const { startIndexer } = await import("./ingestion/indexer");

  // Start the HTTP API.
  serve({
    fetch: app.fetch,
    port: 3000,
  });

  console.log("API listening on http://localhost:3000/v1/health");

  // Start Jetstream in the background.
  void startIndexer().catch((error) => {
    console.error("Indexer crashed:", error);
    process.exitCode = 1;
  });
}

main().catch(console.error);

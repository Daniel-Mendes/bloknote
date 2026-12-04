import { Hono } from "hono";

import ratings from "./routes/ratings";

const app = new Hono().basePath("/v1");

app.route("/", ratings);

app.get("/health", (c) => {
  return c.json({ status: "ok" });
});

export default app;

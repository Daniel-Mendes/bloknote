import { Hono } from "hono";

import summary from "./routes/osm/summary";
import ratings from "./routes/osm/ratings";
import bookmarks from "./routes/osm/bookmarks";
import comments from "./routes/osm/comments";
import ticks from "./routes/osm/ticks";

const app = new Hono().basePath("/v1");

app.route("/", summary);
app.route("/", ratings);
app.route("/", bookmarks);
app.route("/", comments);
app.route("/", ticks);

app.get("/health", (c) => {
  return c.json({ status: "ok" });
});

export default app;

import { createRoute } from "@hono/zod-openapi";

import * as HttpStatusCodes from "../http-status-codes";
import { createRouter } from "../lib/create-app";
import { jsonContent } from "../lib/openapi/helpers";
import { createMessageObjectSchema } from "../lib/openapi/schemas";

const router = createRouter().openapi(
  createRoute({
    method: "get",
    path: "/health",
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        createMessageObjectSchema("OK"),
        "Check the status health",
      ),
    },
  }),
  (c) => {
    return c.json({ message: "OK" }, HttpStatusCodes.OK);
  },
);

export default router;

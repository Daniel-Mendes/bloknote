import { createRoute } from "@hono/zod-openapi";
import { healthHandler } from "@openstatus/health-hono";

import packageJSON from "../../../package.json" with { type: "json" };

import * as HttpStatusCodes from "../http-status-codes";
import { createRouter } from "../lib/create-app";
import { jsonContent } from "../lib/openapi/helpers";
import { HealthResponseSchema } from "../lib/openapi/schemas";

const router = createRouter().openapi(
  createRoute({
    method: "get",
    path: "/health",
    responses: {
      [HttpStatusCodes.OK]: jsonContent(
        HealthResponseSchema,
        "Health check OK or degraded",
      ),
      [HttpStatusCodes.SERVICE_UNAVAILABLE]: jsonContent(
        HealthResponseSchema,
        "Health check unhealthy",
      ),
    },
  }),
  healthHandler({
    probes: [],
    extend: (_report, c) => ({
      version: packageJSON.version.split(".")[0],
      releaseId: packageJSON.version,
      serviceId: packageJSON.name,
      requestId: c.get("requestId"),
    }),
  }),
);

export default router;

import { createRoute } from "@hono/zod-openapi";
import { healthHandler } from "@openstatus/health-hono";

import packageJSON from "../../../package.json" with { type: "json" };

import * as HttpStatusCodes from "../http-status-codes";
import { createRouter } from "../lib/create-app";
import { HealthResponseSchema } from "../lib/openapi/schemas";

const router = createRouter().openapi(
  createRoute({
    method: "get",
    path: "/health",
    tags: ["health"],
    summary: "Health check endpoint",
    responses: {
      [HttpStatusCodes.OK]: {
        content: {
          "application/health+json": {
            schema: HealthResponseSchema,
          },
        },
        description: "Health check ok or degraded",
      },
      [HttpStatusCodes.SERVICE_UNAVAILABLE]: {
        content: {
          "application/health+json": {
            schema: HealthResponseSchema,
          },
        },
        description: "Health check unhealthy",
      },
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

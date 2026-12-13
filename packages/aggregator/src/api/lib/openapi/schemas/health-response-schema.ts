import { z } from "@hono/zod-openapi";

const LatencyMsSchema = z.number().min(0).openapi({
  example: 123,
});
const CheckSchema = z
  .object({
    name: z.string().openapi({
      example: "database",
    }),
    status: z.enum(["ok", "skipped", "timeout"]).openapi({
      example: "ok",
    }),
    critical: z.boolean().openapi({
      example: true,
    }),
    latencyMs: LatencyMsSchema,
    error: z.string().optional().openapi({
      example: "Database connection failed",
    }),
  })
  .refine((check) => check.status !== "ok" || check.error === undefined, {
    message: "An error cannot be provided when status is 'ok'",
    path: ["error"],
  });

const HealthResponseSchema = z
  .object({
    version: z.string().openapi({
      example: "1",
    }),
    releaseId: z.string().openapi({
      example: "1.0.0",
    }),
    serviceId: z.string().openapi({
      example: "aggregator",
    }),
    requestId: z.uuid().openapi({
      example: "123e4567-e89b-12d3-a456-426614174000",
    }),
    status: z.enum(["ok", "unhealthy", "degraded"]).openapi({
      example: "ok",
    }),
    checkedAt: z.string().openapi({
      example: "2023-01-01T00:00:00Z",
    }),
    latencyMs: LatencyMsSchema,
    checks: z.array(CheckSchema),
  })
  .openapi("HealthResponse");

export default HealthResponseSchema;

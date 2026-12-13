import { cors } from "hono/cors";
import type { Schema } from "hono";

import { OpenAPIHono } from "@hono/zod-openapi";
import { requestId } from "hono/request-id";
import { notFound, onError, pinoLogger } from "../middlewares";
import { defaultHook } from "./openapi";

import type { AppBindings, AppOpenAPI } from "./types";
import { trimTrailingSlash } from "hono/trailing-slash";

export function createRouter() {
  return new OpenAPIHono<AppBindings>({
    strict: true,
    defaultHook,
  });
}

export default function createApp() {
  const app = createRouter();
  app.use(trimTrailingSlash());
  // Public read API consumed by the static app from other origins (issue #484)
  app.use("*", cors());
  app.use(requestId()).use(pinoLogger());

  app.notFound(notFound);
  app.onError(onError);
  return app;
}

export function createTestApp<S extends Schema>(router: AppOpenAPI<S>) {
  return createApp().route("/", router);
}

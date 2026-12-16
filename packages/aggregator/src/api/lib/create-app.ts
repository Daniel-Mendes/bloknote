import type { Schema } from "hono";
import { cors } from "hono/cors";
import { createBan } from "@nizam-os/hono-ban";
import { defaultHook } from "@nizam-os/hono-ban/zod";
import { OpenAPIHono } from "@hono/zod-openapi";
import { requestId } from "hono/request-id";
import { trimTrailingSlash } from "hono/trailing-slash";
import {
  CURSOR_PAGINATION_PROFILE,
  errorHandler,
  jsonApi,
  notFoundHandler,
} from "@nizam-os/hono-jsonapi";

import { pinoLogger } from "../middlewares";
import type { AppBindings, AppOpenAPI } from "./types";

export const ban = createBan();

export function createRouter() {
  return new OpenAPIHono<AppBindings>({
    strict: true,
    defaultHook: defaultHook(ban),
  });
}

export default function createApp() {
  const app = createRouter();

  app.use(trimTrailingSlash());
  // Public read API consumed by the static app from other origins (issue #484)
  app.use("*", cors());
  app.use(requestId());
  app.use(pinoLogger());

  app.use(
    jsonApi({
      profiles: [CURSOR_PAGINATION_PROFILE],
    }),
  );
  app.onError(errorHandler());
  app.notFound(notFoundHandler());

  return app;
}

export function createTestApp<S extends Schema>(router: AppOpenAPI<S>) {
  return createApp().route("/", router);
}

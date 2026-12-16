import type { OpenAPIHono, RouteConfig, RouteHandler } from "@hono/zod-openapi";
import type { JsonApiVariables } from "@nizam-os/hono-jsonapi";
import type { Schema } from "hono";
import type { PinoLogger } from "hono-pino";

export interface AppBindings {
  readonly Variables: JsonApiVariables & {
    logger: PinoLogger;
  };
}

export type AppOpenAPI<S extends Schema = {}> = OpenAPIHono<AppBindings, S>;

export type AppRouteHandler<R extends RouteConfig> = RouteHandler<
  R,
  AppBindings
>;

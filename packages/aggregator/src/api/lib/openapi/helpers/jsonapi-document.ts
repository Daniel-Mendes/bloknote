import { z } from "@hono/zod-openapi";
import { atUriSchema } from "../../../../database/schema";

const jsonApiDocumentSchema = <T extends z.ZodType>(data: T) =>
  z.object({
    jsonapi: z
      .looseObject({
        version: z.string().optional().openapi({ example: "1.1" }),
      })
      .optional(),
    data,
  });

export const jsonApiResourceSchema = <
  const Type extends string,
  Attributes extends z.ZodType,
>(
  type: Type,
  attributes: Attributes,
) =>
  z.object({
    type: z.literal(type),
    id: atUriSchema,
    attributes,
    links: z
      .object({
        self: z.string(),
      })
      .optional(),
  });

export const jsonApiResourceDocumentSchema = <
  const Type extends string,
  Attributes extends z.ZodType,
>(
  type: Type,
  attributes: Attributes,
) => jsonApiDocumentSchema(jsonApiResourceSchema(type, attributes));

export const jsonApiCollectionDocumentSchema = <
  const Type extends string,
  Attributes extends z.ZodType,
>(
  type: Type,
  attributes: Attributes,
) =>
  jsonApiDocumentSchema(
    z.array(jsonApiResourceSchema(type, attributes)).readonly(),
  );

import type { ZodSchema } from "./types.ts";

const jsonApiContent = <T extends ZodSchema>(
  schema: T,
  description: string,
) => {
  return {
    content: {
      "application/vnd.api+json": {
        schema,
      },
    },
    description,
  };
};

export default jsonApiContent;

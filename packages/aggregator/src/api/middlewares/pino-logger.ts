import { pinoLogger as logger } from "hono-pino";
import pino from "pino";
import pretty from "pino-pretty";

import { env } from "../../config/env";

function pinoLogger() {
  return logger({
    pino: pino(
      {
        level: env.LOG_LEVEL,
      },
      env.NODE_ENV === "production" ? undefined : pretty(),
    ),
  });
}

export default pinoLogger;

/** Actionable hint for the HTTP status of an API error reply (issue #523) */
const statusHints: Record<number, string> = {
  400: "the request was rejected",
  401: "you are not logged in anymore, log in again",
  403: "the server refused the request",
  404: "not found",
  413: "the request was too large",
  429: "too many requests, try again in a moment",
  500: "the server had a problem, try again later",
  502: "the server is unreachable, try again later",
  503: "the server is overloaded or down, try again later",
};

function statusHint(status: unknown): string | undefined {
  return typeof status === "number" || typeof status === "string" ? statusHints[Number(status)] : undefined;
}

/** Short user-facing error line: the message of Errors and API error replies, else the given fallback (issue #523) */
export function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    if (error instanceof TypeError && /fetch|network/i.test(error.message)) return "Could not reach the server (offline?)";
    return error.message;
  }
  if (typeof error === "string") return error;
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string") {
      const hint = statusHint((error as { status?: unknown }).status);
      return [message, hint].filter(Boolean).join(" — ");
    }
  }
  return fallback;
}

/** Readable single-line text for any thrown value: Error message with its stack, otherwise JSON (issue #423). */
export function errorText(error: unknown): string {
  if (error instanceof Error) {
    // A failed fetch() reads like a crash: name the likely cause instead (issue #523)
    if (error instanceof TypeError && /fetch|network/i.test(error.message)) {
      return "Could not reach the server (offline?). Check your connection and try again.";
    }
    // The OSM API client attaches the HTTP status of the failed reply as the error cause
    const cause = (error as { cause?: unknown }).cause;
    const hint = statusHint(cause);
    if (hint) {
      return `OSM API error ${cause}: ${error.message.replace(/^OSM API: /, "")} — ${hint}.`;
    }
    return `${error.name}: ${error.message}\n${error.stack ?? ""}`;
  }
  if (typeof error === "string") return error;
  if (error === null || error === undefined || typeof error !== "object") return String(error);
  // API error replies thrown as plain objects ({ status: 500, message: "Internal Error" }, the
  // shape of the Atmosphere PDS and the aggregator): the status code plus an actionable hint tell
  // more than the raw dump (issue #523)
  const message = (error as { message?: unknown }).message;
  const hint = statusHint((error as { status?: unknown }).status);
  if (typeof message === "string" && hint) {
    return `API error ${(error as { status: number }).status}: ${message} — ${hint}.`;
  }
  // Non-Error objects (DOMException, unknown shapes): dump everything readable, String() would
  // only show "[object Object]" and hide the actual cause
  const name = (error as object).constructor?.name;
  let dump: string;
  try {
    dump = JSON.stringify(error, null, 2) ?? String(error);
  } catch {
    dump = String(error);
  }
  return [name === "Object" ? undefined : name, typeof message === "string" && message !== dump ? message : undefined, dump]
    .filter(Boolean)
    .join("\n");
}

/** Readable single-line text for any thrown value: Error message with its stack, otherwise JSON (issue #423). */
export function errorText(error: unknown): string {
  if (error instanceof Error) return `${error.name}: ${error.message}\n${error.stack ?? ""}`;
  if (typeof error === "string") return error;
  if (error === null || error === undefined || typeof error !== "object") return String(error);
  // Non-Error objects (DOMException, plain objects like { status: 500 }): dump everything readable,
  // String() would only show "[object Object]" and hide the actual cause
  const name = (error as object).constructor?.name;
  const message = (error as { message?: unknown }).message;
  let dump: string;
  try {
    dump = JSON.stringify(error, null, 2) ?? String(error);
  } catch {
    dump = String(error);
  }
  return [name, typeof message === "string" && message !== dump ? message : undefined, dump]
    .filter(Boolean)
    .join("\n");
}

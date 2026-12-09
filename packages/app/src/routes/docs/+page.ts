import { redirect } from "@sveltejs/kit";
import { resolve } from "$app/paths";

/** /docs redirects to the first documentation page (issue #388) */
export function load() {
  redirect(307, resolve("/docs/[section]", { section: "how-it-works" }));
}

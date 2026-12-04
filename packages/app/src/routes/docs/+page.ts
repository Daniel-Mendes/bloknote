import { redirect } from "@sveltejs/kit";
import { resolve } from "$app/paths";
import { DOC_SECTIONS } from "./sections.ts";

/** The docs are one page per section (issue #388); old ?section= URLs redirect to them */
export function load({ url }) {
  const requested = url.searchParams.get("section");
  const section = DOC_SECTIONS.some((s) => s.id === requested) ? requested! : DOC_SECTIONS[0].id;
  redirect(307, resolve("/docs/[section]", { section }));
}

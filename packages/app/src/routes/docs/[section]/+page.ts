import { error } from "@sveltejs/kit";
import { DOC_SECTIONS } from "#lib/data/docs-sections.js";

/** Prerender one page per documentation section (issue #388) */
export function entries() {
  return DOC_SECTIONS.map((section) => ({ section: section.id }));
}

export function load({ params }: { params: { section: string } }) {
  const section = DOC_SECTIONS.find((s) => s.id === params.section);
  if (!section) error(404, "Unknown documentation page");
  return { section };
}

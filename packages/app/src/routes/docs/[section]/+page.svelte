<script lang="ts">
  import { marked } from "marked";
  import { pageTitle } from "#lib/page-title.js";
  import { DOC_SECTIONS, docMarkdown } from "#lib/data/docs-sections.js";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const html = $derived(marked.parse(docMarkdown(data.section.id), { async: false }) as string);
</script>

<svelte:head>
  <title>{pageTitle(`${data.section.title} | Bloknote`)}</title>
</svelte:head>

<!-- The shell (sidebar with the docs sub items) comes from the root layout (issue #497) -->
<main class="prose prose-sm dark:prose-invert max-w-none">
  <!-- The markdown is authored in this repository, not user input -->
  {@html html}
</main>


<script lang="ts">
  import { marked } from "marked";
  import { resolve } from "$app/paths";
  import { pageTitle } from "#lib/page-title.js";
  import BloknoteLogo from "#components/bloknote-logo.svelte";
  import { Button } from "#components/ui/button/index.js";
  import { DOC_SECTIONS, docMarkdown } from "../sections.ts";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  const userSections = DOC_SECTIONS.filter((s) => s.audience === "user");
  const technicalSections = DOC_SECTIONS.filter((s) => s.audience === "technical");
  const html = $derived(marked.parse(docMarkdown(data.section.id), { async: false }) as string);

  function sectionHref(id: string) {
    return resolve("/docs/[section]", { section: id });
  }
</script>

<svelte:head>
  <title>{pageTitle(`${data.section.title} | Bloknote`)}</title>
</svelte:head>

<div class="min-h-screen bg-background text-foreground">
  <header class="border-b">
    <div class="mx-auto flex h-14 max-w-5xl items-center justify-between px-5 sm:px-8">
      <a href={resolve("/")} class="inline-flex items-center gap-2 font-semibold tracking-tight">
        <BloknoteLogo />
        <span>Bloknote</span>
      </a>
      <nav class="flex items-center gap-4 text-sm text-muted-foreground">
        <a href={resolve("/world/[...slug]", { slug: "" })} class="hover:text-foreground">Browse climbs</a>
        <a href={resolve("/settings")} class="hover:text-foreground">Settings</a>
      </nav>
    </div>
  </header>

  <div class="mx-auto grid max-w-5xl gap-8 px-5 py-8 sm:grid-cols-[14rem_1fr] sm:px-8">
    <aside class="flex flex-col gap-1">
      <p class="px-2 pb-1 text-xs font-semibold uppercase text-muted-foreground">User guide</p>
      {#each userSections as section (section.id)}
        <Button
          variant={data.section.id === section.id ? "secondary" : "ghost"}
          size="sm"
          class="justify-start"
          href={sectionHref(section.id)}
        >
          {section.title}
        </Button>
      {/each}
      <p class="px-2 pt-3 pb-1 text-xs font-semibold uppercase text-muted-foreground">Technical</p>
      {#each technicalSections as section (section.id)}
        <Button
          variant={data.section.id === section.id ? "secondary" : "ghost"}
          size="sm"
          class="justify-start"
          href={sectionHref(section.id)}
        >
          {section.title}
        </Button>
      {/each}
    </aside>

    <main class="prose prose-sm dark:prose-invert max-w-none">
      <!-- The markdown is authored in this repository, not user input -->
      {@html html}
    </main>
  </div>
</div>

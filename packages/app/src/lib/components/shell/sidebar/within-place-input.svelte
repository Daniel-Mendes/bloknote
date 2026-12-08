<script module lang="ts">
  import { getLocalizedName } from "#lib/data/parse/localized-name.js";
  import { dataClient } from "#lib/data/network/data-client.js";
  import type { DataJSONRecord } from "#lib/types.js";

  interface PlaceOption {
    /** Full slug of the child, like `europe/france` */
    slug: string;
    /** Last segment of the slug, like `france` */
    segment: string;
    name: string;
  }

  function parseOptions(children: DataJSONRecord | undefined): PlaceOption[] {
    return Object.entries(children ?? [])
      .map(([slug, data]) => {
        const segment = slug.split("/").at(-1) ?? slug;
        return { slug, segment, name: getLocalizedName(data) || segment };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  /** Children of one place level, cached across dialog opens */
  const levelCache = new Map<string, Promise<PlaceOption[]>>();

  function levelOptionsFor(parent: string): Promise<PlaceOption[]> {
    let pending = levelCache.get(parent);
    if (!pending) {
      pending = dataClient
        .getChildren(parent)
        .then((children) => parseOptions(children))
        .catch(() => []);
      levelCache.set(parent, pending);
    }
    return pending;
  }
</script>

<script lang="ts">
  let {
    segments = $bindable<string[]>([]),
    text = $bindable(""),
    placeholder = "Place name...",
    class: className = "",
  }: {
    /** Confirmed slug segments of the path, one chip each */
    segments?: string[];
    /** The text being typed, not yet part of the path */
    text?: string;
    placeholder?: string;
    class?: string;
  } = $props();

  /** All children of the current level, filtered as the user types */
  let levelOptions = $state<PlaceOption[]>([]);
  let open = $state(false);
  let highlighted = $state(0);
  let input = $state<HTMLInputElement | null>(null);
  /** Display names of the chips, resolved from the level listings */
  let names = $state<Record<string, string>>({});

  const visibleOptions = $derived.by(() => {
    const query = text.trim().toLowerCase();
    const matches = query
      ? levelOptions.filter(
          (option) =>
            option.name.toLowerCase().includes(query) || option.segment.toLowerCase().startsWith(query),
        )
      : levelOptions;
    return matches.slice(0, 8);
  });

  $effect(() => {
    // The options of the current level follow the confirmed chips
    const token = segments.join("/");
    levelOptionsFor(token).then((options) => {
      if (segments.join("/") !== token) return;
      levelOptions = options;
      for (const option of options) names[option.slug] ??= option.name;
    });
  });

  $effect(() => {
    // Chips seeded from an existing slug resolve their display names level by level
    const walk = async () => {
      for (let index = 1; index <= segments.length; index++) {
        const full = segments.slice(0, index).join("/");
        if (names[full]) continue;
        const options = await levelOptionsFor(segments.slice(0, index - 1).join("/"));
        const match = options.find((option) => option.slug === full);
        if (match) names[full] ??= match.name;
      }
    };
    void walk();
  });

  // Typing refilters the level: move the highlight back to the top
  $effect(() => {
    void visibleOptions.length;
    void text;
    highlighted = 0;
  });

  function accept(option: PlaceOption) {
    segments.push(option.segment);
    names[option.slug] ??= option.name;
    text = "";
  }

  /** Accepts the typed text, confirming every level of a pasted full slug at once */
  function acceptText() {
    for (const segment of text.trim().split("/").filter(Boolean)) segments.push(segment);
    text = "";
  }

  /** Clicking a chip offers the options within its parent: the rest of the path is replaced */
  function openParentOptions(index: number) {
    segments = segments.slice(0, index);
    text = "";
    open = true;
    input?.focus();
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (visibleOptions.length === 0) return;
      event.preventDefault();
      open = true;
      const step = event.key === "ArrowDown" ? 1 : visibleOptions.length - 1;
      highlighted = (highlighted + step) % visibleOptions.length;
    } else if (event.key === "Enter") {
      event.preventDefault();
      const selected = open ? visibleOptions[highlighted] : undefined;
      if (selected) accept(selected);
      else acceptText();
    } else if (event.key === "/" || event.key === ">") {
      // A separator confirms what was typed as a new chip
      event.preventDefault();
      acceptText();
    } else if (event.key === "Backspace" && text === "" && segments.length > 0) {
      // Nothing to the left of the caret: the previous chip is deleted instead
      event.preventDefault();
      segments.pop();
      open = true;
    } else if (event.key === "Escape" && open) {
      // Escape closes the suggestions, not the whole search dialog
      event.preventDefault();
      event.stopPropagation();
      open = false;
    }
  }
</script>

<div
  class={`relative flex min-h-8 w-full flex-wrap items-center gap-x-1 gap-y-0.5 rounded-md border border-input bg-transparent px-2 py-1 text-sm shadow-xs transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30 ${className}`}
  onfocusout={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) open = false;
  }}
>
  {#each segments as segment, index (index)}
    <button
      type="button"
      class="flex max-w-40 min-w-0 items-center gap-0.5 rounded-sm bg-muted px-1.5 py-0.5 text-xs hover:bg-accent"
      title={segments.slice(0, index + 1).join("/")}
      onmousedown={(event) => event.preventDefault()}
      onclick={() => openParentOptions(index)}
    >
      <span class="icon-[lucide--chevron-right] size-3 shrink-0 text-muted-foreground" aria-hidden="true"></span>
      <span class="truncate">{names[segments.slice(0, index + 1).join("/")] ?? segment}</span>
    </button>
  {/each}
  <input
    bind:this={input}
    bind:value={text}
    {placeholder}
    aria-label="Filter by place"
    class="min-w-24 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
    onkeydown={onKeydown}
    onfocus={() => (open = true)}
  />
  {#if open && visibleOptions.length > 0}
    <div
      class="absolute top-full left-0 z-20 mt-1 max-h-48 w-full min-w-56 overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
    >
      {#each visibleOptions as option, index (option.slug)}
        <button
          type="button"
          class={`flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1 text-left text-xs ${index === highlighted ? "bg-accent" : ""}`}
          onmousedown={(event) => event.preventDefault()}
          onclick={() => accept(option)}
          onmouseenter={() => (highlighted = index)}
        >
          <span class="truncate">{option.name}</span>
          <span class="shrink-0 text-muted-foreground">{option.segment}</span>
        </button>
      {/each}
    </div>
  {/if}
</div>

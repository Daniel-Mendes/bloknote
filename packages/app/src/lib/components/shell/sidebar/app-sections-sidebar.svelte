<script lang="ts">
  /**
   * The shell sidebar for the non-map pages (issues #497, #499, #500): the settings sections, or
   * the docs sections when browsing the docs. The footer holds the Docs, About and GitHub links.
   */
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import { afterNavigate, goto } from "$app/navigation";
  import { resolve } from "$app/paths";
  import * as Sidebar from "#components/ui/sidebar/index.js";
  import { DOC_SECTIONS } from "#lib/data/docs-sections.js";
  import BloknoteLogo from "#components/bloknote-logo.svelte";
  import AboutDialog from "#components/about-dialog.svelte";

  const pathname = $derived(page.url.pathname);
  const inDocs = $derived(pathname.startsWith(resolve("/docs")));

  const sections = [
    { label: "Settings", href: resolve("/settings"), exact: true },
    { label: "Logbook", href: resolve("/settings/logbook"), exact: false },
    { label: "Account", href: resolve("/settings/account"), exact: false },
  ];

  function isActive(href: string, exact: boolean): boolean {
    return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  }

  const userSections = DOC_SECTIONS.filter((s) => s.audience === "user");
  const technicalSections = DOC_SECTIONS.filter((s) => s.audience === "technical");

  // The back arrow returns to wherever the user was before entering the settings (issue #500):
  // the last page visited outside of the settings is remembered, so the back button always goes
  // there instead of walking back through the settings history.
  const RETURN_STORAGE_KEY = "bloknote:settings-return";
  let hasPreviousPage = $state(false);
  onMount(() => {
    hasPreviousPage = window.history.length > 1;
  });
  afterNavigate((navigation) => {
    const from = navigation.from?.url;
    if (from && !from.pathname.startsWith(resolve("/settings"))) {
      try {
        sessionStorage.setItem(RETURN_STORAGE_KEY, from.pathname + from.search);
      } catch {
        // Session storage unavailable: the back button falls back to the map
      }
    }
  });
  function goBack() {
    let target: string | null = null;
    try {
      target = sessionStorage.getItem(RETURN_STORAGE_KEY);
    } catch {
      // Session storage unavailable: fall back to the map
    }
    void goto(target ?? resolve("world"));
  }

  let aboutOpen = $state(false);
</script>

<Sidebar.Root>
  <Sidebar.Header>
    <div class="flex items-center gap-1 px-2 py-1">
      <a href={resolve("/")} class="flex items-center gap-2 text-sm font-semibold tracking-tight">
        <BloknoteLogo class="size-4" />
        Bloknote
      </a>
      {#if !inDocs && hasPreviousPage}
        <button
          type="button"
          class="ms-auto rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
          aria-label="Go back"
          title="Go back"
          onclick={goBack}
        >
          <span class="icon-[lucide--arrow-left] shrink-0 size-4"></span>
        </button>
      {/if}
    </div>
  </Sidebar.Header>
  <Sidebar.Content>
    {#if inDocs}
      <!-- In the docs, the sidebar lists the docs pages: non-technical and technical, separated
           (issue #499). No settings item shows up here. -->
      <Sidebar.Group>
        <Sidebar.GroupContent>
          <Sidebar.Menu>
            {#each userSections as section (section.id)}
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href={resolve("/docs/[section]", { section: section.id })} isActive={isActive(resolve("/docs/[section]", { section: section.id }), false)}>
                  {section.title}
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            {/each}
            <Sidebar.Separator />
            {#each technicalSections as section (section.id)}
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href={resolve("/docs/[section]", { section: section.id })} isActive={isActive(resolve("/docs/[section]", { section: section.id }), false)}>
                  {section.title}
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            {/each}
          </Sidebar.Menu>
        </Sidebar.GroupContent>
      </Sidebar.Group>
    {:else}
      <Sidebar.Group>
        <Sidebar.GroupContent>
          <Sidebar.Menu>
            {#each sections as section (section.href)}
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href={section.href} isActive={isActive(section.href, section.exact)}>
                  {section.label}
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            {/each}
          </Sidebar.Menu>
        </Sidebar.GroupContent>
      </Sidebar.Group>
    {/if}
  </Sidebar.Content>
  <Sidebar.Footer class="border-t">
    <Sidebar.Menu>
      {#if !inDocs}
        <Sidebar.MenuItem>
          <Sidebar.MenuButton href={resolve("/docs")} isActive={isActive(resolve("/docs"), false)}>
            <span class="icon-[lucide--book-open] shrink-0 size-4"></span>
            Docs
          </Sidebar.MenuButton>
        </Sidebar.MenuItem>
      {/if}
      <Sidebar.MenuItem>
        <!-- Link style, like the footer links it shares the space with (issue #500) -->
        <Sidebar.MenuButton onclick={() => (aboutOpen = true)} class="text-muted-foreground hover:text-foreground">
          <span class="icon-[lucide--info] shrink-0 size-4"></span>
          About Bloknote
        </Sidebar.MenuButton>
      </Sidebar.MenuItem>
      <Sidebar.MenuItem>
        <Sidebar.MenuButton>
          {#snippet child({ props })}
            <a {...props} href="https://github.com/ecstrema/bloknote" target="_blank" rel="noopener noreferrer">
              <span class="icon-[lucide--github] shrink-0 size-4"></span>
            </a>
          {/snippet}
        </Sidebar.MenuButton>
      </Sidebar.MenuItem>
    </Sidebar.Menu>
  </Sidebar.Footer>
</Sidebar.Root>

<AboutDialog bind:open={aboutOpen} />


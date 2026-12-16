<script lang="ts">
  /**
   * The shell sidebar for the non-map pages (issues #497, #499, #500): the settings sections, or
   * the docs sections when browsing the docs. The footer holds the Docs and About links; the back
   * arrow lives in the top bar (issue #501).
   */
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import * as Sidebar from "#components/ui/sidebar/index.js";
  import { DOC_SECTIONS } from "#lib/data/docs-sections.js";
  import BloknoteLogo from "#components/bloknote-logo.svelte";
  import AboutDialog from "#components/about-dialog.svelte";

  const pathname = $derived(page.url.pathname);
  const inDocs = $derived(pathname.startsWith(resolve("/docs")));

  const sections = [
    { label: "Settings", href: resolve("/settings"), exact: true },
    { label: "Account", href: resolve("/settings/account"), exact: false },
    { label: "Logbook", href: resolve("/settings/logbook"), exact: false },
    { label: "Downloads", href: resolve("/settings/downloads"), exact: false },
  ];

  function isActive(href: string, exact: boolean): boolean {
    return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  }

  const userSections = DOC_SECTIONS.filter((s) => s.audience === "user");
  const technicalSections = DOC_SECTIONS.filter((s) => s.audience === "technical");

  let aboutOpen = $state(false);
</script>

<Sidebar.Root>
  <Sidebar.Header>
    <div class="flex items-center gap-1 px-2 py-1">
      <a href={resolve("/")} aria-label="Go back to the home page" title="Go back to the home page" class="flex items-center gap-2 text-sm font-semibold tracking-tight">
        <BloknoteLogo class="size-4" />
        Bloknote
      </a>
    </div>
  </Sidebar.Header>
  <Sidebar.Content>
    {#if inDocs}
      <!-- In the docs, the sidebar lists the docs pages: non-technical and technical, separated
           (issue #499). No settings item shows up here. -->
      <Sidebar.Group>
        <Sidebar.GroupContent>
          <!-- Less compact than the map sidebar: the settings/docs pages have plenty of space
               below the sections (issue #504) -->
          <Sidebar.Menu class="gap-1">
            {#each userSections as section (section.id)}
              <Sidebar.MenuItem>
                <Sidebar.MenuButton size="lg" href={resolve("/docs/[section]", { section: section.id })} isActive={isActive(resolve("/docs/[section]", { section: section.id }), false)}>
                  {section.title}
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            {/each}
            <Sidebar.Separator />
            {#each technicalSections as section (section.id)}
              <Sidebar.MenuItem>
                <Sidebar.MenuButton size="lg" href={resolve("/docs/[section]", { section: section.id })} isActive={isActive(resolve("/docs/[section]", { section: section.id }), false)}>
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
          <Sidebar.Menu class="gap-1">
            {#each sections as section (section.href)}
              <Sidebar.MenuItem>
                <Sidebar.MenuButton size="lg" href={section.href} isActive={isActive(section.href, section.exact)}>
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
    </Sidebar.Menu>
  </Sidebar.Footer>
</Sidebar.Root>

<AboutDialog bind:open={aboutOpen} />


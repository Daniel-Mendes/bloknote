<script lang="ts">
  /** The shell sidebar for the non-map pages (issue #497): the settings sections and the docs */
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import * as Sidebar from "#components/ui/sidebar/index.js";
  import { DOC_SECTIONS } from "#lib/data/docs-sections.js";

  const pathname = $derived(page.url.pathname);
  const docsHref = (id: string) => resolve("/docs/[section]", { section: id });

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
</script>

<Sidebar.Root>
  <Sidebar.Header>
    <a href={resolve("/")} class="flex items-center gap-2 px-2 py-1 text-sm font-semibold tracking-tight">
      <span class="icon-[lucide--mountain] size-4"></span>
      Bloknote
    </a>
  </Sidebar.Header>
  <Sidebar.Content>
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
          <Sidebar.MenuItem>
            <Sidebar.MenuButton href={resolve("/docs")} isActive={isActive(resolve("/docs"), false)}>
              Docs
            </Sidebar.MenuButton>
            <!-- The docs pages are sub items of the docs entry (issue #497) -->
            <Sidebar.MenuSub>
              {#each userSections as section (section.id)}
                <Sidebar.MenuSubItem>
                  <Sidebar.MenuSubButton href={docsHref(section.id)} isActive={isActive(docsHref(section.id), false)}>
                    {section.title}
                  </Sidebar.MenuSubButton>
                </Sidebar.MenuSubItem>
              {/each}
              {#each technicalSections as section (section.id)}
                <Sidebar.MenuSubItem>
                  <Sidebar.MenuSubButton href={docsHref(section.id)} isActive={isActive(docsHref(section.id), false)}>
                    {section.title}
                  </Sidebar.MenuSubButton>
                </Sidebar.MenuSubItem>
              {/each}
            </Sidebar.MenuSub>
          </Sidebar.MenuItem>
        </Sidebar.Menu>
      </Sidebar.GroupContent>
    </Sidebar.Group>
  </Sidebar.Content>
</Sidebar.Root>


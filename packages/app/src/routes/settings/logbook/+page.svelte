<script lang="ts">
  import * as Tabs from "#components/ui/tabs/index.js";
  import { atproto } from "#lib/data/network/atproto.svelte.js";
  import AtprotoLogin from "#lib/components/atproto-login.svelte";
  import UserStatsPanel from "./user-stats-panel.svelte";
  import TickImport from "./tick-import.svelte";
  import TicksList from "./ticks-list.svelte";
  import { page } from "$app/state";
  import { goto } from "$app/navigation";
  import {
    parseLogbookFilter,
    serializeLogbookFilter,
    toggleLogbookFilter,
    type LogbookFilter,
    type LogbookSortMode,
  } from "./logbook-filter.js";
  import { browser } from "$app/env";

  let filter = $state<LogbookFilter | undefined>(
    browser ? parseLogbookFilter(page.url.searchParams.get("tickFilter")) : undefined,
  );
  let sort = $state<LogbookSortMode>("places");

  $effect(() => {
    const next = parseLogbookFilter(page.url.searchParams.get("tickFilter"));
    if (serializeLogbookFilter(next) !== serializeLogbookFilter(filter)) filter = next;
  });

  function setFilter(next: LogbookFilter) {
    filter = toggleLogbookFilter(filter, next);
    const url = new URL(window.location.href);
    const value = serializeLogbookFilter(filter);
    if (value) url.searchParams.set("tickFilter", value);
    else url.searchParams.delete("tickFilter");
    void goto(url, { replace: true, shallow: true });
  }
</script>

<Tabs.Content value="logbook" class="flex flex-col gap-4">
  {#if !atproto.configured}
    <!-- Not connected (issue #263): the same Atmosphere login form as the account page -->
    <section class="grid gap-4 border-t py-6 sm:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)] sm:items-start">
      <div>
        <h2 class="font-medium">Atmosphere</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Stores your personal climbing activity on the AT Protocol—logbook entries and ascents, comments, star ratings,
          and bookmarked climbs—in your own data repository, separate from OpenStreetMap.
        </p>
      </div>
      <AtprotoLogin />
    </section>
  {:else}
    <TickImport />
    <UserStatsPanel {filter} onfilter={setFilter} onlength={() => (sort = "length")} />
    <TicksList {filter} bind:sort onclear={() => filter && setFilter(filter)} />
  {/if}
</Tabs.Content>

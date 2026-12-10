<script lang="ts">
  // The shell (sidebar with the sections) moved into the root layout (issue #497): the settings
  // layout only keeps the legacy ?tab= redirect
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import type { Snippet } from "svelte";

  const { children }: { children: Snippet } = $props();

  // Legacy links and in-flight OAuth logins still point to /settings?tab=account
  $effect(() => {
    const pathname = page.url.pathname;
    const isAccount = pathname === resolve("/settings/account");
    const isLogbook = pathname === resolve("/settings/logbook");
    if (!isAccount && !isLogbook && ["account", "accounts"].includes(page.url.searchParams.get("tab") ?? "")) {
      void goto(resolve("/settings/account"), { replace: true });
    }
  });
</script>

{@render children?.()}


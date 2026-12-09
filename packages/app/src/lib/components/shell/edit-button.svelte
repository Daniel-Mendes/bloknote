<script lang="ts">
  import { Button } from "#components/ui/button/index.js";
  import { getAppState } from "#lib/data/app-state.js";
  import { loginPrompt } from "#lib/data/login-prompt.svelte.js";

  const appState = getAppState();
</script>

<!-- Edit entry point when not connected (issue #159): pressing it opens the shared login dialog -->
{#if !appState.osmUser.loggedIn}
  <Button
    size="sm"
    class="fixed right-5 bottom-5 z-30 rounded-full shadow-lg"
    title="Edit this page"
    onclick={() => loginPrompt.open("osm")}
  >
    <span aria-hidden="true" class="icon-[lucide--pencil] shrink-0 size-4"></span>
    Edit
  </Button>
{/if}

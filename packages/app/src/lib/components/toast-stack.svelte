<script lang="ts">
  import { dismissToast, toasts } from "./toasts.svelte.js";
  import { Button } from "./ui/button/index.js";
</script>

<div class="pointer-events-none fixed right-5 bottom-5 z-50 flex flex-col items-end gap-2">
  {#each toasts as toast (toast.id)}
    <div
      class="pointer-events-auto flex flex-col gap-2 rounded-2xl bg-popover p-4 text-popover-foreground shadow"
      role="status"
    >
      <p class="text-sm">{toast.message}</p>
      {#if toast.detail}<p class="text-xs text-muted-foreground">{toast.detail}</p>{/if}
      {#if toast.actions?.length}
        <div class="flex gap-2">
          {#each toast.actions as action (action.label)}
            <Button
              size="sm"
              variant={action.variant ?? "default"}
              onclick={() => {
                action.onclick();
                dismissToast(toast.id);
              }}
            >
              {action.label}
            </Button>
          {/each}
        </div>
      {/if}
    </div>
  {/each}
</div>
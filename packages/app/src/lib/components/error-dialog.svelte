<script lang="ts">
  import * as Dialog from "#components/ui/dialog/index.js";
  import { Button } from "#components/ui/button/index.js";

  /**
   * Reusable error dialog (issue #271): failures that would otherwise end as an inline technical
   * message are explained in plain language, with the raw error available in a collapsible
   * section for bug reports.
   */
  let {
    open = $bindable(false),
    title = "Something went wrong",
    description = "",
    details,
    onretry,
  }: {
    open: boolean;
    title?: string;
    description?: string;
    /** Raw technical error, collapsed by default */
    details?: string;
    onretry?: () => void;
  } = $props();
</script>

<Dialog.Root bind:open>
  <Dialog.Content class="max-h-[90vh] overflow-y-auto sm:max-w-md">
    <Dialog.Header>
      <Dialog.Title class="flex items-center gap-2">
        <span aria-hidden="true" class="icon-[lucide--circle-alert] size-5 shrink-0 text-destructive"></span>
        {title}
      </Dialog.Title>
      <Dialog.Description class="text-sm text-muted-foreground">{description}</Dialog.Description>
    </Dialog.Header>

    {#if details}
      <details class="rounded-md border bg-muted/40 px-2.5 py-1.5 text-xs text-muted-foreground">
        <summary class="cursor-pointer select-none">Technical details</summary>
        <p class="mt-1 break-words font-mono">{details}</p>
      </details>
    {/if}

    <Dialog.Footer class="gap-2">
      {#if onretry}
        <Button size="sm" onclick={() => { open = false; onretry(); }}>Retry</Button>
      {/if}
      <Button size="sm" variant={onretry ? "outline" : "default"} onclick={() => (open = false)}>Close</Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
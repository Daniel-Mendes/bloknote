<script lang="ts">
  import { navigating, updated } from "$app/state";
  import { resolve } from "$app/paths";
  import { localDb, DATA_STALE_AFTER_DAYS } from "#lib/data/db/local-db.svelte.js";
  import { apiUrl } from "#lib/data/network/api-url.js";
  import { pruneWeatherCache } from "#lib/data/network/weather.js";

  const downloading = $derived(localDb.status === "downloading");
  const downloadPercent = $derived(localDb.total ? Math.min(100, (localDb.loaded / localDb.total) * 100) : undefined);

  // Sveltekit checks for updates on navigation. We need this for idle pages.
  $effect(() => {
    const interval = setInterval(
      async () => {
        if (await updated.check()) {
          console.log("New version found");
        }
      },
      15 * 60 * 1000,
    ); // 15 minutes

    return () => clearInterval(interval);
  });

  import "./layout.css";

  import { setMode, userPrefersMode } from "#lib/data/mode.svelte.js";
  import { onMount, untrack } from "svelte";
  import { i18n, initLocale, isLocale, setLocale } from "#lib/i18n.svelte.js";
  import { atproto } from "#lib/data/network/atproto.svelte.js";
  import { gradingScales } from "#lib/data/grading-scales.svelte.js";
  import EditNudge from "#lib/components/shell/edit-nudge.svelte";
  import PreAlphaWarning from "#lib/components/shell/pre-alpha-warning.svelte";
  import ToastStack from "#lib/components/toast-stack.svelte";
  import { showToast } from "#lib/components/toasts.svelte.js";
  const { children } = $props();

  const DATA_REFRESH_INTERVAL = 6 * 60 * 60 * 1000;
  /** Set right before reloading for an app update, consumed after the reload to confirm it (issue #370) */
  const APP_UPDATED_KEY = "bloknote:app-updated";

  type DataUpdate = { version: string; date?: string; bytes?: number };

  /** Set when the published dataset differs from the one stored locally */
  let dataUpdate = $state<DataUpdate>();
  let dismissedVersion = $state<string>();

  /** Whether the user dismissed the app update banner */
  let dismissed = $state(false);

  /** Whether the user dismissed the ATProto permissions banner (issue #227) */
  let permissionsDismissed = $state(false);

  /** How old the locally stored dataset is, in a human-readable form */
  function dataAgeLabel(): string {
    const days = localDb.dataAgeDays;
    if (days === undefined) return "an unknown date";
    if (days <= 0) return "today";
    if (days === 1) return "yesterday";
    if (days <= DATA_STALE_AFTER_DAYS) return `${days} days ago`;
    return `${days} days ago (over a week old)`;
  }

  async function checkForDataUpdate(): Promise<void> {
    // Offline: the version check requires the network, and the SW must not serve a cached copy
    if (!navigator.onLine) return;
    if (localDb.status === "unknown" && localDb.hasMarker) await localDb.init();
    if (!localDb.ready || !localDb.persistent) return;

    try {
      const response = await fetch(apiUrl("", "data-version.json"), { cache: "no-store" });
      if (!response.ok) return;
      const { version, date, bytes } = (await response.json()) as {
        version: number;
        date?: string;
        bytes?: number;
      };
      if (!version) return;
      const published = String(version);
      if (published === localDb.dataVersion) return;
      // Already announced this version: reassigning would re-fire the announcement toast on
      // every check while the dataset is not updated (issue #383)
      if (dataUpdate?.version === published) return;
      dataUpdate = { version: published, date, bytes };
    } catch (error) {
      console.error("Failed to check for updated climbing data:", error);
    }
  }

  function updateData(): void {
    if (!dataUpdate) return;
    const { version, bytes } = dataUpdate;
    dataUpdate = undefined;
    void localDb.refresh(version, bytes);
  }

  // When a visited page turns out to have newer data on OSM, check whether a newer dataset is published.
  $effect(() => {
    if (localDb.upstreamChanged) untrack(() => void checkForDataUpdate());
  });

  onMount(() => {
    pruneWeatherCache();
    void initLocale();
    void checkForDataUpdate();
    const interval = setInterval(checkForDataUpdate, DATA_REFRESH_INTERVAL);
    // If the reload of a previous "Update" landed here, confirm the new version (issue #370)
    if (localStorage.getItem(APP_UPDATED_KEY)) {
      localStorage.removeItem(APP_UPDATED_KEY);
      showToast("You are now on the latest version of Bloknote.");
    }
    return () => clearInterval(interval);
  });

  // Apply the appearance, language and grading scales synced from the ATProto account when they
  // change on it (issues #187 and #238). Only differing values are applied, so a synced change
  // never pushes back: the pushes happen in the settings page when the user edits the settings
  // themselves, and gradingScales.applyRemote is a no-op when nothing differs.
  $effect(() => {
    const remote = atproto.settings;
    if (!atproto.session || !remote) return;
    untrack(() => {
      if (remote.mode && remote.mode !== userPrefersMode.current) setMode(remote.mode);
      if (remote.locale && isLocale(remote.locale) && remote.locale !== i18n.locale) void setLocale(remote.locale);
      gradingScales.applyRemote(remote);
    });
  });
  // Announce available updates as toasts (bottom-right). Toasts with actions stay until dismissed,
  // and the dismissal states below prevent them from reappearing for the same version/session.
  $effect(() => {
    if (dataUpdate && dataUpdate.version !== dismissedVersion) {
      showToast("New climbing data is available", {
        detail: `Your offline data is from ${dataAgeLabel()}`,
        timeout: 0,
        actions: [
          { label: "Update", onclick: () => updateData() },
          { label: "Dismiss", variant: "outline", onclick: () => (dismissedVersion = dataUpdate?.version) },
        ],
      });
    }
  });

  $effect(() => {
    if (updated.current && !dismissed) {
      showToast("A new version of Bloknote is available", {
        timeout: 0,
        actions: [
          {
            label: "Update",
            onclick: () => {
              localStorage.setItem(APP_UPDATED_KEY, "1");
              window.location.reload();
            },
          },
          { label: "Dismiss", variant: "outline", onclick: () => (dismissed = true) },
        ],
      });
    }
  });

  $effect(() => {
    if (atproto.session && atproto.needsNewPermissions && !permissionsDismissed) {
      showToast("Reconnect your ATProto account", {
        detail:
          "New features need permissions that your current connection is missing. Disconnect and reconnect your account to grant them.",
        timeout: 0,
        actions: [
          {
            label: "Reconnect",
            onclick: () => (window.location.href = resolve("/settings/account")),
          },
          { label: "Dismiss", variant: "outline", onclick: () => (permissionsDismissed = true) },
        ],
      });
    }
  });
  $effect(() => {
    if (atproto.sessionExpired) {
      showToast("Your ATProto session has expired", {
        detail:
          "Your ticks are still visible below, but syncing them needs you to reconnect your account.",
        timeout: 0,
        actions: [
          { label: "Reconnect", onclick: () => (window.location.href = resolve("/settings/account")) },
          { label: "Dismiss", variant: "outline", onclick: () => (atproto.sessionExpired = false) },
        ],
      });
    }
  });
</script>

{#if downloading && downloadPercent !== undefined}
  <div
    class="fixed top-0 inset-x-0 h-0.5 z-50 bg-primary/20"
    role="progressbar"
    aria-label={localDb.phase === "parsing" ? "Parsing data" : "Downloading data"}
  >
    <div class="h-full bg-primary transition-[width]" style:width="{downloadPercent}%"></div>
  </div>
{:else if downloading || navigating.to}
  <div class="fixed top-0 inset-x-0 h-0.5 z-50 overflow-hidden bg-primary/20" role="progressbar" aria-label="Loading">
    <div class="loader-bar h-full w-1/3 bg-primary"></div>
  </div>
{/if}

{@render children()}

<EditNudge />

<PreAlphaWarning />

<ToastStack />

<style>
  .loader-bar {
    animation: loader-slide 1.1s ease-in-out infinite;
  }
  @keyframes loader-slide {
    from {
      transform: translateX(-100%);
    }
    to {
      transform: translateX(300%);
    }
  }
</style>

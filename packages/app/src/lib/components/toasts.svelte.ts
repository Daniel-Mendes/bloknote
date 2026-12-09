export interface ToastAction {
  label: string;
  onclick: () => void;
  variant?: "default" | "outline";
}

export interface Toast {
  id: number;
  message: string;
  detail?: string;
  /** When set, the toast stays until the user triggers one of the actions */
  actions?: ToastAction[];
  /** Auto-dismiss delay in ms; 0 keeps the toast until dismissed. Defaults to 2600. */
  timeout?: number;
}

/** The floating notifications shown by {@link ToastStack}, mounted once in the root layout */
export const toasts = $state<Toast[]>([]);

let nextId = 1;
/** Auto-dismiss timers by toast id, so a repeated identical toast restarts the visible one */
const timers = new Map<number, ReturnType<typeof setTimeout>>();

export function showToast(message: string, opts: { detail?: string; actions?: ToastAction[]; timeout?: number } = {}) {
  const timeout = opts.timeout ?? 2600;
  // Reactive effects re-run for the same cause many times (a re-checked version, a sync failing
  // again), and update toasts never auto-dismiss: an identical visible toast is kept instead of
  // stacking copies that buried the UI (issue #383).
  const existing = toasts.find((toast) => toast.message === message && toast.detail === opts.detail);
  if (existing) {
    const timer = timers.get(existing.id);
    if (timer) {
      clearTimeout(timer);
      timers.set(existing.id, setTimeout(() => dismissToast(existing.id), timeout));
    }
    return existing.id;
  }
  const id = nextId++;
  toasts.push({ id, message, ...opts });
  if (timeout > 0) timers.set(id, setTimeout(() => dismissToast(id), timeout));
  return id;
}

export function dismissToast(id: number) {
  const timer = timers.get(id);
  if (timer) {
    clearTimeout(timer);
    timers.delete(id);
  }
  const index = toasts.findIndex((toast) => toast.id === id);
  if (index !== -1) toasts.splice(index, 1);
}
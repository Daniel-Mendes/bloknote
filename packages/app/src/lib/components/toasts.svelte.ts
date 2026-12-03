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

export function showToast(message: string, opts: { detail?: string; actions?: ToastAction[]; timeout?: number } = {}) {
  const id = nextId++;
  toasts.push({ id, message, ...opts });
  const timeout = opts.timeout ?? 2600;
  if (timeout > 0) setTimeout(() => dismissToast(id), timeout);
  return id;
}

export function dismissToast(id: number) {
  const index = toasts.findIndex((toast) => toast.id === id);
  if (index !== -1) toasts.splice(index, 1);
}
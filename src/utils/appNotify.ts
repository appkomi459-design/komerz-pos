export type AppToastVariant = 'warning' | 'error' | 'success' | 'info';

export interface AppToastPayload {
  id: number;
  message: string;
  title?: string;
  variant: AppToastVariant;
}

type Listener = (toast: AppToastPayload) => void;

const listeners = new Set<Listener>();
let nextId = 1;

export function appNotify(
  message: string,
  variant: AppToastVariant = 'warning',
  title?: string
) {
  const payload: AppToastPayload = {
    id: nextId++,
    message,
    title,
    variant,
  };
  listeners.forEach((fn) => fn(payload));
}

export function subscribeAppToasts(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

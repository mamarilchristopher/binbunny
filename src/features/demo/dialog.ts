import { useSyncExternalStore } from 'react';

/**
 * Stand-ins for the dialogs iOS shows the real app (photo access, delete confirmation, share
 * sheet). The browser demo runs inside a frame that blocks alert() and confirm(), so the demo
 * draws its own. Web build only.
 */
export type DialogButton = {
  id: string;
  label: string;
  style?: 'default' | 'cancel' | 'destructive';
};

export type DialogSpec = {
  title: string;
  message?: string;
  buttons: DialogButton[];
  /** Shown under the dialog, on the dimmed background. */
  note?: string;
};

type Pending = DialogSpec & { resolve: (buttonId: string) => void };

let current: Pending | null = null;
const queue: Pending[] = [];
const listeners = new Set<() => void>();

function showNext() {
  current = queue.shift() ?? null;
  listeners.forEach((listener) => listener());
}

/** Shows a dialog and resolves with the id of the button the user tapped. */
export function showDialog(spec: DialogSpec): Promise<string> {
  return new Promise((resolve) => {
    queue.push({ ...spec, resolve });
    if (!current) showNext();
  });
}

export function answerDialog(buttonId: string) {
  const answered = current;
  if (!answered) return;
  showNext();
  answered.resolve(buttonId);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCurrentDialog(): DialogSpec | null {
  return useSyncExternalStore(subscribe, () => current);
}

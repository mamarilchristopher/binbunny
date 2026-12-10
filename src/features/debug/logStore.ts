import { useSyncExternalStore } from 'react';

import { photosModule, type LogEvent } from '@/features/photos/photos';

export type LogLine = LogEvent & { at: number };

const MAX_LINES = 400;
let lines: LogLine[] = [];
const listeners = new Set<() => void>();
let started = false;

function push(line: LogLine) {
  lines = [line, ...lines].slice(0, MAX_LINES);
  listeners.forEach((listener) => listener());
}

/** Starts collecting Swift log lines. Call once, at app start. */
export function startLogCollection() {
  if (started || !photosModule) return;
  started = true;
  photosModule.addListener('onLog', (event) => push({ ...event, at: Date.now() }));
}

/** Adds a line from the TypeScript side, for the same debug screen. */
export function logFromApp(level: LogEvent['level'], message: string) {
  push({ level, message, at: Date.now() });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function snapshot() {
  return lines;
}

/** Newest first. */
export function useLogs(): LogLine[] {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

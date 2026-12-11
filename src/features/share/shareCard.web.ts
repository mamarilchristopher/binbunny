import type { RefObject } from 'react';
import type { HostInstance } from 'react-native';

export type ShareOutcome = 'opened' | 'unavailable';

/**
 * The browser demo cannot take a picture of a card (the capture library needs an extra web
 * package the app does not ship), so it says what the phone does instead.
 */
export async function shareCard(_card: RefObject<HostInstance | null>): Promise<ShareOutcome> {
  return 'unavailable';
}

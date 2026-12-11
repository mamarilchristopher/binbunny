import * as Sharing from 'expo-sharing';
import type { RefObject } from 'react';
import type { HostInstance } from 'react-native';
import { captureRef } from 'react-native-view-shot';

export type ShareOutcome = 'opened' | 'unavailable';

/**
 * Takes a picture of a card on screen and opens the iPhone share sheet with it (Save Image,
 * Messages, Instagram and so on). The picture is a PNG made on the phone, in a temporary file
 * that iOS removes when the app closes. The app sends nothing anywhere: only the person's own
 * choice in the share sheet does. Capture uses react-native-view-shot and the share sheet
 * expo-sharing, both approved 2026-12-12 (decision 76).
 */
export async function shareCard(card: RefObject<HostInstance | null>): Promise<ShareOutcome> {
  if (!card.current) throw new Error('The card is not on screen yet.');
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  // The card is 360 x 640 points, so a 3x iPhone makes a 1080 x 1920 story-sized picture.
  const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' });
  const fileUri = uri.startsWith('file://') ? uri : `file://${uri}`;
  // No mimeType or UTI: on iOS they would add a second extension to the .png file name.
  await Sharing.shareAsync(fileUri);
  return 'opened';
}

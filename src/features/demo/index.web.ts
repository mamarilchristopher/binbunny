import { router } from 'expo-router';
import { Linking, Share } from 'react-native';

import appConfig from '../../../app.json';

import { showDialog } from './dialog';
import { DemoPhotos } from './engine';
import { DemoFrame } from './Frame';
import type { Demo } from './types';

/**
 * The browser demo (docs/DEMO.md). Metro picks this file only for the web build, so none of it,
 * and none of the sample photos, ship in the iPhone app.
 */

// The same photo-access text the iPhone app shows, read from app.json.
const usageText = appConfig.expo.ios.infoPlist.NSPhotoLibraryUsageDescription;

const photos = new DemoPhotos(usageText);

// The demo runs in a sandboxed frame with no share sheet and no Settings app, so these two
// show what the phone would do instead.
Share.share = async (content) => {
  const message = 'message' in content && content.message ? content.message : '';
  await showDialog({
    title: 'Share',
    message: `The iOS share sheet opens with this text:\n\n“${message}”`,
    buttons: [{ id: 'ok', label: 'OK', style: 'cancel' }],
    note: 'Sharing sends numbers only, never a photo.',
  });
  return { action: Share.dismissedAction, activityType: undefined };
};

Linking.openSettings = async () => {
  const choice = await showDialog({
    title: 'Settings › Bin Bunny › Photos',
    message: 'On the phone this opens iOS Settings. Pick the access the demo should switch to.',
    buttons: [
      { id: 'full', label: 'Full Access' },
      { id: 'limited', label: 'Limited Access' },
      { id: 'cancel', label: 'Cancel', style: 'cancel' },
    ],
  });
  if (choice === 'full' || choice === 'limited') {
    photos.setAccess(choice);
    router.replace('/');
  }
};

export const demo: Demo = {
  photos,
  imageFor: (assetId) => photos.imageFor(assetId),
  Frame: DemoFrame,
};

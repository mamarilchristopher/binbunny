import type { ComponentType, ReactNode } from 'react';
import type { ImageRequireSource } from 'react-native';

import type { PhotosApi } from '@/features/photos/api';

/** The browser demo. Only the web build has one (index.web.ts); the iPhone app gets null. */
export type Demo = {
  /** Stand-in for the native photo module, driven by drawn sample photos. */
  photos: PhotosApi;
  imageFor: (assetId: string) => ImageRequireSource | undefined;
  /** Wraps the app: the demo strip at the top and the stand-in iOS dialogs. */
  Frame: ComponentType<{ children: ReactNode }>;
};

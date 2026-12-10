import BinBunnyPhotos from '@modules/bin-bunny-photos';

export * from '@modules/bin-bunny-photos';

/**
 * The native photo module, or null when the installed development build was made
 * before the module existed. Screens check for null and show `MissingModule`.
 */
export const photosModule = BinBunnyPhotos;

/** expo-image loads `ph://` addresses straight from the photo library, on the phone. */
export function thumbnailUri(assetId: string): string {
  return `ph://${assetId}`;
}

import { Redirect } from 'expo-router';

import { MissingModule } from '@/components/MissingModule';
import { photosModule } from '@/features/photos/photos';

/** Sends the user to the right first screen from photo access and scan progress. */
export default function Start() {
  if (!photosModule) {
    return <MissingModule />;
  }
  const access = photosModule.getAccess();
  if (access === 'notDetermined') {
    return <Redirect href="/welcome" />;
  }
  if (access === 'denied' || access === 'restricted') {
    return <Redirect href="/access" />;
  }
  const scan = photosModule.getScanState();
  const scanned = scan.total > 0 && scan.scanned >= scan.total;
  return <Redirect href={scanned ? '/report' : '/scan'} />;
}

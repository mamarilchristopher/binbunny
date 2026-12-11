import { Redirect } from 'expo-router';

/**
 * Any address the app doesn't know goes to the start screen, which picks the right first
 * screen. The browser demo needs this because it opens at the hosting page's own address.
 */
export default function NotFound() {
  return <Redirect href="/" />;
}

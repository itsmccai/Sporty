import { Redirect } from "expo-router";

/**
 * (tabs) index: redirect to match as the default tab.
 */
export default function TabsIndex() {
  return <Redirect href="/(tabs)/match" />;
}

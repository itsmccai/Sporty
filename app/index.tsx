import { Redirect } from "expo-router";

/**
 * Root route: redirects to landing as the app home.
 */
export default function Index() {
  return <Redirect href="/landing" />;
}

import { Redirect } from "expo-router";

/**
 * 根页面：重新定向到landing页面作为首页.
 */
export default function Index() {
  return <Redirect href="/landing" />;
}

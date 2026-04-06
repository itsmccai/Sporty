import { Stack } from "expo-router";

/**
 * Expo Router 的 Stack：
 * 把 step1 到 step5 作为一组页面管理，
 * 默认 header 隐藏掉，自己写返回按钮。
 * ref：https://docs.expo.dev/router/advanced/stack/?utm_source
 */
export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}

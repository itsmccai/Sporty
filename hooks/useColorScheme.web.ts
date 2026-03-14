import { useColorScheme as useRNColorScheme } from "react-native";

/**
 * Web 端的 useColorScheme，可与原生实现不同（例如读取 prefers-color-scheme）
 */
export function useColorScheme() {
  return useRNColorScheme();
}

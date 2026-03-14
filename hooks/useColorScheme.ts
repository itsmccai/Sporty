import { useColorScheme as useRNColorScheme } from "react-native";

/**
 * 返回当前系统的外观主题：'light' | 'dark' | null
 * 用于 ThemeProvider 切换明暗主题
 */
export function useColorScheme() {
  return useRNColorScheme();
}

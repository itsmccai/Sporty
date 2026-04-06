import StepStreakCard from "@/app/components/StepStreakCard";
import { auth } from "@/lib/firebase";
import { router } from "expo-router";
import { signOut } from "firebase/auth";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Text } from "react-native-paper";

export default function ProfileTab() {
  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/landing");
    } catch {
      // 登出失败时仍回到落地页，避免卡在已登录栈
      router.replace("/landing");
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <StepStreakCard />

        <View style={styles.content}>
          <Text variant="headlineMedium">Profile</Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button mode="outlined" onPress={handleLogout} style={styles.logoutBtn}>
          Log out
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FFF7F4",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  content: {
    paddingHorizontal: 16,
    marginTop: 20,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(0,0,0,0.08)",
    backgroundColor: "#FFF7F4",
  },
  logoutBtn: {
    borderColor: "#c62828",
  },
});
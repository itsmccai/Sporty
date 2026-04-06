import { Stack } from "expo-router";

export default function ChatStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: "#ededed" },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="index" options={{ title: "Chats" }} />
      <Stack.Screen name="leaderboard" options={{ title: "Step leaderboard" }} />
      <Stack.Screen name="activity/[activityId]" options={{ title: "Group" }} />
      <Stack.Screen name="[peerId]" options={{ title: "Chat" }} />
    </Stack>
  );
}

import { ChatRoom } from "@/app/components/ChatRoom";
import { db } from "@/lib/firebase";
import { chatIdFor } from "@/lib/chatMessages";
import { getMutualPeerIds } from "@/lib/matchmaking";
import { useAuth } from "@/providers/AuthProvider";
import { Stack, router, useLocalSearchParams, useNavigation } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { doc, getDoc } from "firebase/firestore";

export default function PeerChatScreen() {
  const { peerId } = useLocalSearchParams<{ peerId: string }>();
  const { user } = useAuth();
  const navigation = useNavigation();
  const [title, setTitle] = useState("Chat");
  const [mutualOk, setMutualOk] = useState<boolean | null>(null);

  const resolvedPeerId = Array.isArray(peerId) ? peerId[0] : peerId;
  const chatId =
    user && resolvedPeerId ? chatIdFor(user.uid, resolvedPeerId) : "";

  useEffect(() => {
    if (!resolvedPeerId || !user) {
      setMutualOk(false);
      return;
    }
    let cancelled = false;
    getMutualPeerIds(user.uid).then((mutual) => {
      if (!cancelled) setMutualOk(mutual.has(resolvedPeerId));
    });
    return () => {
      cancelled = true;
    };
  }, [resolvedPeerId, user]);

  useEffect(() => {
    const id = resolvedPeerId;
    if (!id || mutualOk !== true) return;

    getDoc(doc(db, "users", id)).then((snap) => {
      const ud = snap.data() as Record<string, unknown> | undefined;
      const name =
        typeof ud?.nickname === "string" && ud.nickname.trim()
          ? ud.nickname.trim()
          : typeof ud?.email === "string"
            ? ud.email.split("@")[0]
            : id.slice(0, 8);
      setTitle(name);
    });
  }, [resolvedPeerId, mutualOk]);

  useEffect(() => {
    navigation.setOptions({ title });
  }, [navigation, title]);

  if (mutualOk === null) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <Stack.Screen options={{ title: "Chat" }} />
        <ActivityIndicator />
      </View>
    );
  }

  if (mutualOk === false || !chatId) {
    return (
      <View style={[styles.screen, styles.centered, styles.gate]}>
        <Stack.Screen options={{ title: "Chat" }} />
        <Text style={styles.gateTitle}>Not a mutual match</Text>
        <Text style={styles.gateBody}>
          只有互相喜欢的人可以私聊。去 Match 滑卡互相喜欢吧。
        </Text>
        <Pressable style={styles.gateBtn} onPress={() => router.back()}>
          <Text style={styles.gateBtnText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title }} />
      <ChatRoom chatId={chatId} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#ECE5DD" },
  centered: { justifyContent: "center", alignItems: "center" },
  gate: { paddingHorizontal: 28 },
  gateTitle: { fontSize: 18, fontWeight: "700", color: "#111", marginBottom: 10, textAlign: "center" },
  gateBody: { fontSize: 15, color: "#6b7280", textAlign: "center", lineHeight: 22, marginBottom: 20 },
  gateBtn: { backgroundColor: "#9d2235", paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10 },
  gateBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});

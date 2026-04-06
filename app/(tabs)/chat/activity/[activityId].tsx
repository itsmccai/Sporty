import { ChatRoom } from "@/app/components/ChatRoom";
import { db } from "@/lib/firebase";
import { activityGroupChatId } from "@/lib/chatMessages";
import { useAuth } from "@/providers/AuthProvider";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import {
  arrayUnion,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";

export default function ActivityGroupChatScreen() {
  const { activityId } = useLocalSearchParams<{ activityId: string }>();
  const { user } = useAuth();
  const id = Array.isArray(activityId) ? activityId[0] : activityId;
  const chatId = id ? activityGroupChatId(id) : "";

  const [title, setTitle] = useState("Activity chat");
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    if (!id || !user) {
      setAllowed(false);
      return;
    }
    let cancelled = false;
    (async () => {
      const [actSnap, chatSnap] = await Promise.all([
        getDoc(doc(db, "activities", id)),
        getDoc(doc(db, "chats", chatId)),
      ]);
      if (cancelled) return;

      const actData = actSnap.data() as Record<string, unknown> | undefined;
      const ap = actData?.participants;
      const actList = Array.isArray(ap)
        ? ap.filter((p): p is string => typeof p === "string")
        : [];
      const inActivity = actList.includes(user.uid);

      const chatData = chatSnap.data() as Record<string, unknown> | undefined;
      const cp = chatData?.participants;
      const chatList = Array.isArray(cp)
        ? cp.filter((p): p is string => typeof p === "string")
        : [];

      if (inActivity && !chatSnap.exists()) {
        try {
          await setDoc(
            doc(db, "chats", chatId),
            {
              chatType: "activity",
              activityId: id,
              activityTitle:
                typeof actData?.title === "string" ? actData.title : "Activity",
              participants: actList.length > 0 ? actList : [user.uid],
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch {
          // create 失败时下面仍可能因缺文档无法收消息
        }
      } else if (inActivity && chatSnap.exists() && !chatList.includes(user.uid)) {
        try {
          await updateDoc(doc(db, "chats", chatId), {
            participants: arrayUnion(user.uid),
            updatedAt: serverTimestamp(),
          });
        } catch {
          // 规则已允许按活动成员读消息；列表 array-contains 可能仍缺本 uid
        }
      }

      setAllowed(inActivity);

      const tChat =
        typeof chatData?.activityTitle === "string" ? chatData.activityTitle : "";
      const tAct = typeof actData?.title === "string" ? actData.title : "";
      const t = tChat.trim() || tAct.trim();
      if (t) setTitle(t);
    })();
    return () => {
      cancelled = true;
    };
  }, [id, user, chatId]);

  if (allowed === null) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <Stack.Screen options={{ title: "Group" }} />
        <ActivityIndicator />
      </View>
    );
  }

  if (allowed === false || !chatId) {
    return (
      <View style={[styles.screen, styles.centered, styles.gate]}>
        <Stack.Screen options={{ title: "Group" }} />
        <Text style={styles.gateTitle}>Cannot open this chat</Text>
        <Text style={styles.gateBody}>
          Join the activity first to access the group chat.
        </Text>
        <Pressable style={styles.btn} onPress={() => router.back()}>
          <Text style={styles.btnText}>Go back</Text>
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
  gateTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111",
    marginBottom: 10,
    textAlign: "center",
  },
  gateBody: {
    fontSize: 15,
    color: "#6b7280",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 20,
  },
  btn: {
    backgroundColor: "#9d2235",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});

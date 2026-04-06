import { db } from "@/lib/firebase";
import { getMutualPeerIds } from "@/lib/matchmaking";
import { useAuth } from "@/providers/AuthProvider";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { Text } from "react-native-paper";
import { collection, doc, getDoc, onSnapshot, query, where } from "firebase/firestore";

type ChatRowDm = {
  kind: "dm";
  chatId: string;
  peerId: string;
  title: string;
  photoUrl: string | null;
  updatedAt: Date | null;
};

type ChatRowActivity = {
  kind: "activity";
  chatId: string;
  activityId: string;
  title: string;
  updatedAt: Date | null;
};

type ChatRow = ChatRowDm | ChatRowActivity;

const ROW_BG = "#fff";
const SEP = "#e5e5ea";

export default function ChatListScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [rows, setRows] = useState<ChatRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setRows([]);
      setLoading(false);
      return;
    }

    const q = query(collection(db, "chats"), where("participants", "array-contains", user.uid));
    const unsub = onSnapshot(
      q,
      async (snap) => {
        const mutual = await getMutualPeerIds(user.uid);
        const next: ChatRow[] = [];

        for (const d of snap.docs) {
          const data = d.data();
          const parts = data.participants as string[] | undefined;
          if (!parts?.length || !parts.includes(user.uid)) continue;

          if (data.chatType === "activity") {
            const activityId =
              typeof data.activityId === "string" ? data.activityId : "";
            if (!activityId) continue;
            const title =
              typeof data.activityTitle === "string" && data.activityTitle.trim()
                ? data.activityTitle.trim()
                : "Activity";
            const ts = data.updatedAt;
            const updatedAt =
              ts && typeof ts.toDate === "function" ? ts.toDate() : null;
            next.push({
              kind: "activity",
              chatId: d.id,
              activityId,
              title,
              updatedAt,
            });
            continue;
          }

          if (parts.length !== 2) continue;
          const other = parts.find((p) => p !== user.uid);
          if (!other || !mutual.has(other)) continue;

          const uSnap = await getDoc(doc(db, "users", other));
          const ud = uSnap.data() as Record<string, unknown> | undefined;
          const nickname =
            typeof ud?.nickname === "string" && ud.nickname.trim()
              ? ud.nickname.trim()
              : typeof ud?.email === "string"
                ? ud.email.split("@")[0]
                : other.slice(0, 8);
          const urls = ud?.photoUrls;
          const photoUrl =
            Array.isArray(urls) && typeof urls[0] === "string" ? urls[0] : null;
          const ts = data.updatedAt;
          const updatedAt =
            ts && typeof ts.toDate === "function" ? ts.toDate() : null;
          next.push({
            kind: "dm",
            chatId: d.id,
            peerId: other,
            title: nickname,
            photoUrl,
            updatedAt,
          });
        }

        next.sort(
          (a, b) => (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0)
        );
        setRows(next);
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );

    return () => unsub();
  }, [user]);

  const renderAvatar = (uri: string | null, fallback: string) => (
    <View style={styles.avatarWrap}>
      {uri ? (
        <Image source={{ uri }} style={styles.avatarImg} contentFit="cover" />
      ) : (
        <Text style={styles.avatarLetter}>{fallback.charAt(0).toUpperCase()}</Text>
      )}
    </View>
  );

  return (
    <View style={styles.screen}>
      <Pressable
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
        onPress={() => router.push("/(tabs)/chat/leaderboard")}
      >
        {renderAvatar(null, "步")}
        <View style={styles.rowBody}>
          <View style={styles.rowTop}>
            <Text style={styles.rowTitle} numberOfLines={1}>
              步数排行榜
            </Text>
          </View>
          <Text style={styles.rowSub} numberOfLines={1}>
            查看互滑匹配好友今日步数
          </Text>
        </View>
      </Pressable>
      <View style={styles.sep} />

      {loading ? (
        <ActivityIndicator style={styles.loader} />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) => item.chatId}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            if (item.kind === "activity") {
              return (
                <Pressable
                  style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                  onPress={() =>
                    router.push(`/(tabs)/chat/activity/${item.activityId}` as never)
                  }
                >
                  {renderAvatar(null, "活")}
                  <View style={styles.rowBody}>
                    <View style={styles.rowTop}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                    </View>
                    <Text style={styles.rowSub} numberOfLines={1}>
                      Activity group · 参加者のみ
                    </Text>
                  </View>
                </Pressable>
              );
            }
            return (
              <Pressable
                style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                onPress={() => router.push(`/(tabs)/chat/${item.peerId}` as never)}
              >
                {renderAvatar(item.photoUrl, item.title)}
                <View style={styles.rowBody}>
                  <View style={styles.rowTop}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                  </View>
                  <Text style={styles.rowSub} numberOfLines={1}>
                    Mutual match · 私聊
                  </Text>
                </View>
              </Pressable>
            );
          }}
          ItemSeparatorComponent={() => <View style={styles.hairline} />}
          ListEmptyComponent={
            !loading ? (
              <Text style={styles.empty}>
                暂无会话。在 Match 里互赞可私聊；参加活动后可进活动群聊。
              </Text>
            ) : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f2f2f7" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: ROW_BG,
    minHeight: 72,
  },
  rowPressed: { backgroundColor: "#e8e8ed" },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: SEP },
  hairline: { height: StyleSheet.hairlineWidth, backgroundColor: SEP, marginLeft: 88 },
  avatarWrap: {
    width: 52,
    height: 52,
    borderRadius: 6,
    backgroundColor: "#07c160",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImg: { width: "100%", height: "100%" },
  avatarLetter: { color: "#fff", fontSize: 22, fontWeight: "700" },
  rowBody: { flex: 1, marginLeft: 12, justifyContent: "center" },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rowTitle: { fontSize: 17, fontWeight: "600", color: "#000", flex: 1 },
  rowSub: { fontSize: 14, color: "#8e8e93", marginTop: 4 },
  loader: { marginTop: 24 },
  empty: { textAlign: "center", color: "#8e8e93", marginTop: 32, paddingHorizontal: 32 },
});

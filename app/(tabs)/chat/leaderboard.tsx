import { db } from "@/lib/firebase";
import { getMutualPeerIds } from "@/lib/matchmaking";
import { localDateKey } from "@/lib/dateKey";
import { useAuth } from "@/providers/AuthProvider";
import { Image } from "expo-image";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Text } from "react-native-paper";
import { useFocusEffect } from "@react-navigation/native";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "firebase/firestore";

type RankRow = {
  uid: string;
  name: string;
  photoUrl: string | null;
  steps: number | null;
};

export default function StepLeaderboardScreen() {
  const { user } = useAuth();
  const [rows, setRows] = useState<RankRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) {
      setRows([]);
      setLoading(false);
      return;
    }

    const today = localDateKey();
    const mutual = await getMutualPeerIds(user.uid);
    const q = query(collection(db, "chats"), where("participants", "array-contains", user.uid));
    const snap = await getDocs(q);
    const peerIds = new Set<string>();
    for (const d of snap.docs) {
      const parts = d.data().participants as string[] | undefined;
      const other = parts?.find((p) => p !== user.uid);
      if (!other || !mutual.has(other)) continue;
      peerIds.add(other);
    }

    const uids = [user.uid, ...peerIds];
    const rankData: RankRow[] = [];

    for (const uid of uids) {
      const uSnap = await getDoc(doc(db, "users", uid));
      const ud = uSnap.data() as Record<string, unknown> | undefined;
      const name =
        typeof ud?.nickname === "string" && ud.nickname.trim()
          ? ud.nickname.trim()
          : typeof ud?.email === "string"
            ? ud.email.split("@")[0]
            : uid.slice(0, 8);
      const urls = ud?.photoUrls;
      const photoUrl =
        Array.isArray(urls) && typeof urls[0] === "string" ? urls[0] : null;
      const dayKey = typeof ud?.stepsDayKey === "string" ? ud.stepsDayKey : "";
      const raw = ud?.stepsToday;
      const steps =
        dayKey === today && typeof raw === "number" && !Number.isNaN(raw)
          ? raw
          : null;

      rankData.push({ uid, name, photoUrl, steps });
    }

    rankData.sort((a, b) => {
      const sa = a.steps ?? -1;
      const sb = b.steps ?? -1;
      return sb - sa;
    });

    setRows(rankData);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        setLoading(true);
        try {
          await load();
        } finally {
          if (alive) setLoading(false);
        }
      })();
      return () => {
        alive = false;
      };
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <Text style={styles.hint}>
        Today: steps among you and people you matched with. Open Profile so your steps sync from Apple Health.
      </Text>

      {loading ? (
        <ActivityIndicator style={styles.loader} />
      ) : (
        rows.map((item, index) => (
          <View
            key={item.uid}
            style={[styles.row, index === 0 ? styles.rowFirst : null]}
          >
            <Text style={styles.rankNum}>{index + 1}</Text>
            <View style={styles.avatarWrap}>
              {item.photoUrl ? (
                <Image
                  source={{ uri: item.photoUrl }}
                  style={styles.avatarImg}
                  contentFit="cover"
                />
              ) : (
                <Text style={styles.avatarLetter}>
                  {item.name.charAt(0).toUpperCase()}
                </Text>
              )}
            </View>
            <View style={styles.rowMid}>
              <Text style={styles.name} numberOfLines={1}>
                {item.name}
                {item.uid === user?.uid ? " (you)" : ""}
              </Text>
              <Text style={styles.sub}>
                {item.steps != null
                  ? `${item.steps.toLocaleString()} steps`
                  : "No steps for today yet"}
              </Text>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f2f2f7" },
  content: { paddingBottom: 32 },
  hint: {
    padding: 16,
    fontSize: 14,
    color: "#6b7280",
    lineHeight: 20,
  },
  loader: { marginTop: 24 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: "#fff",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#e5e5ea",
  },
  rowFirst: { backgroundColor: "#fff9e6" },
  rankNum: {
    width: 28,
    fontSize: 16,
    fontWeight: "700",
    color: "#9d2235",
  },
  avatarWrap: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: "#e5e7eb",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImg: { width: "100%", height: "100%" },
  avatarLetter: { fontSize: 18, fontWeight: "700", color: "#374151" },
  rowMid: { flex: 1, marginLeft: 12 },
  name: { fontSize: 17, fontWeight: "600", color: "#111" },
  sub: { fontSize: 14, color: "#8e8e93", marginTop: 4 },
});

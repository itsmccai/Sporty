import { db } from "@/lib/firebase";
import { useAuth } from "@/providers/AuthProvider";
import { Image } from "expo-image";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { doc, getDoc } from "firebase/firestore";

export default function ActivityDetailScreen() {
  const { activityId } = useLocalSearchParams<{ activityId: string }>();
  const { user } = useAuth();
  const id = Array.isArray(activityId) ? activityId[0] : activityId;

  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [sport, setSport] = useState("");
  const [time, setTime] = useState("");
  const [locationText, setLocationText] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [participants, setParticipants] = useState<string[]>([]);
  const [canChat, setCanChat] = useState(false);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    let alive = true;
    getDoc(doc(db, "activities", id)).then((snap) => {
      if (!alive) return;
      const d = snap.data() as Record<string, unknown> | undefined;
      if (!d) {
        setLoading(false);
        return;
      }
      setTitle(typeof d.title === "string" ? d.title : "Activity");
      setSport(typeof d.sport === "string" ? d.sport : "");
      setTime(typeof d.time === "string" ? d.time : "");
      setLocationText(typeof d.locationText === "string" ? d.locationText : "");
      const u = d.photoUrl;
      setPhotoUrl(typeof u === "string" && u.trim() ? u.trim() : null);
      const p = d.participants;
      const list = Array.isArray(p)
        ? p.filter((x): x is string => typeof x === "string")
        : [];
      setParticipants(list);
      if (user && list.includes(user.uid)) setCanChat(true);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [id, user]);

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: title || "Activity" }} />
      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} />
      ) : (
        <>
          <View style={styles.coverWrap}>
            {photoUrl ? (
              <Image source={{ uri: photoUrl }} style={styles.cover} contentFit="cover" />
            ) : (
              <View style={[styles.cover, styles.coverPh]} />
            )}
          </View>
          <Text style={styles.h1}>{title}</Text>
          {sport ? <Text style={styles.meta}>{sport}</Text> : null}
          {time ? <Text style={styles.meta}>{time}</Text> : null}
          {locationText ? <Text style={styles.meta}>{locationText}</Text> : null}
          <Text style={styles.count}>{participants.length} joined</Text>
          {canChat ? (
            <Pressable
              style={styles.chatBtn}
              onPress={() => router.push(`/(tabs)/chat/activity/${id}` as never)}
            >
              <Text style={styles.chatBtnText}>Open group chat</Text>
            </Pressable>
          ) : (
            <Text style={styles.hint}>Join this activity on the Activity tab to use group chat.</Text>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F2F2F7", padding: 20 },
  coverWrap: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 16,
    backgroundColor: "#e5e7eb",
  },
  cover: { width: "100%", height: "100%" },
  coverPh: { backgroundColor: "#e8eaed" },
  h1: { fontSize: 22, fontWeight: "800", color: "#111", marginBottom: 8 },
  meta: { fontSize: 15, color: "#4b5563", marginBottom: 6 },
  count: { fontSize: 14, fontWeight: "600", color: "#111", marginTop: 8 },
  chatBtn: {
    marginTop: 24,
    backgroundColor: "#9d2235",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  chatBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  hint: { marginTop: 20, fontSize: 14, color: "#6b7280", lineHeight: 20 },
});

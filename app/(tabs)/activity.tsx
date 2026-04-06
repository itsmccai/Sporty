import { auth, db, storage, storageBucket } from "@/lib/firebase";
import { useAuth } from "@/providers/AuthProvider";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { activityGroupChatId } from "@/lib/chatMessages";
import {
  Timestamp,
  addDoc,
  arrayUnion,
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { getDownloadURL, ref as storageRef } from "firebase/storage";

const ACCENT = "#9D2235";
const BG = "#F2F2F7";
const CARD = "#FFFFFF";
const TEXT = "#1F2937";
const MUTED = "#6B7280";

type ActivityListItem = {
  id: string;
  photoUrl: string | null;
  title: string;
  sport: string;
  timeLabel: string;
  locationText: string;
  participantCount: number;
  capacity: number;
  hostUid: string;
  participants: string[];
  entryFree: boolean;
  entryFee: number;
};

function formatActivityTime(raw: unknown): string {
  if (raw instanceof Timestamp) {
    return raw.toDate().toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  if (typeof raw === "string" && raw.trim()) return raw.trim();
  return "—";
}

function createdAtMillis(data: Record<string, unknown>): number {
  const c = data.createdAt;
  if (c instanceof Timestamp) return c.toMillis();
  if (
    c != null &&
    typeof c === "object" &&
    "toMillis" in c &&
    typeof (c as Timestamp).toMillis === "function"
  ) {
    return (c as Timestamp).toMillis();
  }
  return 0;
}

/** 日元展示（整数円） */
function formatYen(amount: number): string {
  const n = Math.round(amount);
  return `¥${n.toLocaleString("ja-JP")}`;
}

function mapDoc(id: string, data: Record<string, unknown>): ActivityListItem {
  const raw = data.participants;
  const participants = Array.isArray(raw)
    ? raw.filter((p): p is string => typeof p === "string")
    : [];
  const participantCount = participants.length;
  const cap = data.capacity;
  const capacity = typeof cap === "number" && !Number.isNaN(cap) ? cap : 0;

  const title = typeof data.title === "string" ? data.title : "Untitled";
  const sport = typeof data.sport === "string" ? data.sport : "—";
  const locationText =
    typeof data.locationText === "string" ? data.locationText : "—";
  const photoUrl =
    typeof data.photoUrl === "string" && data.photoUrl.trim()
      ? data.photoUrl.trim()
      : null;

  const hostUid = typeof data.hostUid === "string" ? data.hostUid : "";

  let entryFree = true;
  let entryFee = 0;
  if (data.entryFree === false) {
    entryFree = false;
    const fee = data.entryFee;
    entryFee = typeof fee === "number" && !Number.isNaN(fee) ? fee : 0;
  } else if (data.entryFree === true) {
    entryFree = true;
    entryFee = 0;
  }

  return {
    id,
    photoUrl,
    title,
    sport,
    timeLabel: formatActivityTime(data.time ?? data.startsAt),
    locationText,
    participantCount,
    capacity,
    hostUid,
    participants,
    entryFree,
    entryFee,
  };
}

type CoverPick = { uri: string; base64?: string };

function base64ToUint8Array(b64: string): Uint8Array {
  const binaryString = atob(b64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function uriToUint8ArrayViaXHR(uri: string): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = () => resolve(new Uint8Array(xhr.response as ArrayBuffer));
    xhr.onerror = () => reject(new Error("Failed to read image"));
    xhr.responseType = "arraybuffer";
    xhr.open("GET", uri, true);
    xhr.send();
  });
}

async function uploadActivityCover(uid: string, cover: CoverPick): Promise<string> {
  const path = `activities/${uid}/covers/${Date.now()}.jpg`;
  const bytes = cover.base64
    ? base64ToUint8Array(cover.base64)
    : await uriToUint8ArrayViaXHR(cover.uri);
  const u = auth.currentUser;
  if (!u) throw new Error("Not logged in");
  const idToken = await u.getIdToken();
  const uploadUrl = `https://firebasestorage.googleapis.com/v0/b/${storageBucket}/o?name=${encodeURIComponent(path)}`;
  const body =
    bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
      ? bytes
      : bytes.slice();
  const res = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "image/jpeg",
    },
    body: body as unknown as BodyInit,
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Storage ${res.status}: ${detail.slice(0, 120)}`);
  }
  return getDownloadURL(storageRef(storage, path));
}

function emptyForm() {
  return {
    title: "",
    sport: "",
    locationText: "",
    time: "",
    capacity: "",
    cover: null as CoverPick | null,
    priceMode: "free" as "free" | "paid",
    priceInput: "",
  };
}

export default function ActivityTab() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();

  const [items, setItems] = useState<ActivityListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [posting, setPosting] = useState(false);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "activities"),
      (snap) => {
        setError(null);
        const sorted = [...snap.docs].sort((a, b) => {
          const da = a.data() as Record<string, unknown>;
          const db = b.data() as Record<string, unknown>;
          return createdAtMillis(db) - createdAtMillis(da);
        });
        const next: ActivityListItem[] = sorted.map((d) =>
          mapDoc(d.id, d.data() as Record<string, unknown>)
        );
        setItems(next);
        setLoading(false);
      },
      (err) => {
        setError(err.message ?? "Failed to load activities");
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const closeModal = () => {
    setModalOpen(false);
    setForm(emptyForm());
  };

  const pickCover = async () => {
    let ImagePicker: typeof import("expo-image-picker");
    try {
      ImagePicker = await import("expo-image-picker");
    } catch {
      alert("Photo library is not available in this build.");
      return;
    }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      alert("Photo library permission is required.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.85,
      base64: true,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const a = result.assets[0];
    setForm((f) => ({
      ...f,
      cover: { uri: a.uri, base64: a.base64 ?? undefined },
    }));
  };

  const handlePost = async () => {
    if (!user) {
      alert("Please sign in to post an activity.");
      return;
    }
    const title = form.title.trim();
    if (!title) {
      alert("Please enter a title.");
      return;
    }
    const cap = parseInt(form.capacity.trim(), 10);
    if (Number.isNaN(cap) || cap < 1) {
      alert("Please enter a valid capacity (positive number).");
      return;
    }

    let entryFree = true;
    let entryFee = 0;
    if (form.priceMode === "paid") {
      const p = parseFloat(form.priceInput.replace(",", "."));
      if (Number.isNaN(p) || p <= 0) {
        alert("Enter an amount in yen greater than 0, or choose 無料.");
        return;
      }
      entryFree = false;
      entryFee = Math.round(p);
    }

    setPosting(true);
    try {
      let photoUrl: string | null = null;
      if (form.cover) {
        photoUrl = await uploadActivityCover(user.uid, form.cover);
      }

      const actRef = await addDoc(collection(db, "activities"), {
        title,
        sport: form.sport.trim(),
        locationText: form.locationText.trim(),
        time: form.time.trim(),
        capacity: cap,
        hostUid: user.uid,
        participants: [user.uid],
        createdAt: serverTimestamp(),
        photoUrl: photoUrl ?? null,
        entryFree,
        entryFee,
      });
      await setDoc(doc(db, "chats", activityGroupChatId(actRef.id)), {
        chatType: "activity",
        activityId: actRef.id,
        activityTitle: title,
        participants: [user.uid],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      closeModal();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to post activity");
    } finally {
      setPosting(false);
    }
  };

  const handleJoin = async (activityId: string) => {
    if (!user) {
      alert("Please sign in to join.");
      return;
    }
    setJoiningId(activityId);
    const gid = activityGroupChatId(activityId);
    try {
      await updateDoc(doc(db, "activities", activityId), {
        participants: arrayUnion(user.uid),
      });
      try {
        await updateDoc(doc(db, "chats", gid), {
          participants: arrayUnion(user.uid),
          updatedAt: serverTimestamp(),
        });
      } catch {
        const a = await getDoc(doc(db, "activities", activityId));
        const data = a.data() as Record<string, unknown> | undefined;
        const parts = Array.isArray(data?.participants)
          ? (data.participants as unknown[]).filter((p): p is string => typeof p === "string")
          : [];
        if (parts.includes(user.uid)) {
          await setDoc(
            doc(db, "chats", gid),
            {
              chatType: "activity",
              activityId,
              activityTitle:
                typeof data?.title === "string" ? data.title : "Activity",
              participants: parts,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        }
      }
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not join");
    } finally {
      setJoiningId(null);
    }
  };

  const fabBottom = Math.max(insets.bottom, 12) + 8;

  return (
    <View style={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          items.length === 0 && !loading ? styles.listEmpty : null,
        ]}
        ListHeaderComponent={<Text style={styles.pageTitle}>Activities</Text>}
        renderItem={({ item }) => {
          const isHost = user?.uid === item.hostUid;
          const isJoined = user ? item.participants.includes(user.uid) : false;
          const full =
            item.capacity > 0 && item.participantCount >= item.capacity;
          const showJoin =
            user && !isHost && !isJoined && !full;

          const priceLabel = item.entryFree ? "無料" : formatYen(item.entryFee);

          return (
            <View style={styles.card}>
              <Pressable
                style={({ pressed }) => [pressed && styles.cardPressed]}
                onPress={() => router.push(`/activity/${item.id}` as never)}
              >
                <View style={styles.coverWrap}>
                  {item.photoUrl ? (
                    <Image
                      source={{ uri: item.photoUrl }}
                      style={styles.cover}
                      contentFit="cover"
                      transition={150}
                    />
                  ) : (
                    <View style={[styles.cover, styles.coverPlaceholder]} />
                  )}
                </View>
                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.sport}>{item.sport}</Text>
                  <Text style={styles.priceLine}>{priceLabel}</Text>
                  <Text style={styles.meta} numberOfLines={1}>
                    {item.timeLabel}
                  </Text>
                  <Text style={styles.meta} numberOfLines={2}>
                    {item.locationText}
                  </Text>
                  <Text style={styles.count}>
                    {item.capacity > 0
                      ? `${item.participantCount} / ${item.capacity}`
                      : `${item.participantCount}`}
                  </Text>
                </View>
              </Pressable>
              {showJoin ? (
                <Pressable
                  style={[
                    styles.joinBtn,
                    joiningId === item.id && styles.joinBtnDisabled,
                  ]}
                  onPress={() => handleJoin(item.id)}
                  disabled={joiningId === item.id}
                >
                  {joiningId === item.id ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.joinBtnText}>Join</Text>
                  )}
                </Pressable>
              ) : null}
            </View>
          );
        }}
        ListEmptyComponent={
          loading ? null : error ? (
            <Text style={styles.emptyMuted}>{error}</Text>
          ) : (
            <Text style={styles.empty}>No activities yet</Text>
          )
        }
      />

      {loading ? (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <ActivityIndicator size="large" color={ACCENT} />
        </View>
      ) : null}

      <Pressable
        style={[styles.fab, { bottom: fabBottom }]}
        onPress={() => setModalOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Post new activity"
      >
        <Text style={styles.fabPlus}>+</Text>
      </Pressable>

      <Modal
        visible={modalOpen}
        animationType="slide"
        transparent
        onRequestClose={closeModal}
      >
        <KeyboardAvoidingView
          style={styles.modalRoot}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Pressable style={styles.modalBackdrop} onPress={closeModal} />
          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>New activity</Text>
              <Pressable
                onPress={closeModal}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <Text style={styles.sheetClose}>✕</Text>
              </Pressable>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.label}>Cover (optional)</Text>
              <Pressable style={styles.coverPick} onPress={pickCover}>
                {form.cover ? (
                  <Image
                    source={{ uri: form.cover.uri }}
                    style={styles.coverPickImg}
                    contentFit="cover"
                  />
                ) : (
                  <Text style={styles.coverPickHint}>Tap to choose image</Text>
                )}
              </Pressable>
              {form.cover ? (
                <Pressable onPress={() => setForm((f) => ({ ...f, cover: null }))}>
                  <Text style={styles.removeCover}>Remove image</Text>
                </Pressable>
              ) : null}

              <Text style={styles.label}>Title</Text>
              <TextInput
                style={styles.input}
                value={form.title}
                onChangeText={(t) => setForm((f) => ({ ...f, title: t }))}
                placeholder="Activity title"
                placeholderTextColor={MUTED}
              />

              <Text style={styles.label}>Sport</Text>
              <TextInput
                style={styles.input}
                value={form.sport}
                onChangeText={(t) => setForm((f) => ({ ...f, sport: t }))}
                placeholder="e.g. Running"
                placeholderTextColor={MUTED}
              />

              <Text style={styles.label}>Location</Text>
              <TextInput
                style={styles.input}
                value={form.locationText}
                onChangeText={(t) => setForm((f) => ({ ...f, locationText: t }))}
                placeholder="Where"
                placeholderTextColor={MUTED}
              />

              <Text style={styles.label}>Time</Text>
              <TextInput
                style={styles.input}
                value={form.time}
                onChangeText={(t) => setForm((f) => ({ ...f, time: t }))}
                placeholder="e.g. Sat 10:00"
                placeholderTextColor={MUTED}
              />

              <Text style={styles.label}>Capacity</Text>
              <TextInput
                style={styles.input}
                value={form.capacity}
                onChangeText={(t) => setForm((f) => ({ ...f, capacity: t }))}
                placeholder="Max participants"
                placeholderTextColor={MUTED}
                keyboardType="number-pad"
              />

              <Text style={styles.label}>参加費（円）</Text>
              <View style={styles.priceRow}>
                <Pressable
                  style={[
                    styles.priceChip,
                    form.priceMode === "free" && styles.priceChipOn,
                  ]}
                  onPress={() => setForm((f) => ({ ...f, priceMode: "free" }))}
                >
                  <Text
                    style={[
                      styles.priceChipText,
                      form.priceMode === "free" && styles.priceChipTextOn,
                    ]}
                  >
                    無料
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.priceChip,
                    form.priceMode === "paid" && styles.priceChipOn,
                  ]}
                  onPress={() => setForm((f) => ({ ...f, priceMode: "paid" }))}
                >
                  <Text
                    style={[
                      styles.priceChipText,
                      form.priceMode === "paid" && styles.priceChipTextOn,
                    ]}
                  >
                    有料
                  </Text>
                </Pressable>
              </View>
              {form.priceMode === "paid" ? (
                <TextInput
                  style={styles.input}
                  value={form.priceInput}
                  onChangeText={(t) => setForm((f) => ({ ...f, priceInput: t }))}
                  placeholder="例: 500（円・整数）"
                  placeholderTextColor={MUTED}
                  keyboardType="number-pad"
                />
              ) : null}

              <Pressable
                style={[styles.postBtn, posting && styles.postBtnDisabled]}
                onPress={handlePost}
                disabled={posting}
              >
                {posting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.postBtnText}>Post</Text>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: BG,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: TEXT,
    marginBottom: 16,
    marginTop: 8,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  listEmpty: {
    flexGrow: 1,
    justifyContent: "center",
  },
  card: {
    backgroundColor: CARD,
    borderRadius: 16,
    marginBottom: 14,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardPressed: {
    opacity: 0.92,
  },
  coverWrap: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: "#E5E7EB",
  },
  cover: {
    width: "100%",
    height: "100%",
  },
  coverPlaceholder: {
    backgroundColor: "#E8EAED",
  },
  cardBody: {
    padding: 14,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: TEXT,
    marginBottom: 6,
  },
  sport: {
    fontSize: 14,
    fontWeight: "600",
    color: ACCENT,
    marginBottom: 4,
  },
  priceLine: {
    fontSize: 14,
    fontWeight: "700",
    color: TEXT,
    marginBottom: 6,
  },
  meta: {
    fontSize: 14,
    color: MUTED,
    marginBottom: 4,
    lineHeight: 20,
  },
  count: {
    fontSize: 13,
    fontWeight: "600",
    color: TEXT,
    marginTop: 6,
  },
  joinBtn: {
    marginHorizontal: 14,
    marginBottom: 14,
    backgroundColor: ACCENT,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  joinBtnDisabled: {
    opacity: 0.75,
  },
  joinBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  empty: {
    textAlign: "center",
    fontSize: 16,
    color: MUTED,
    paddingTop: 48,
  },
  emptyMuted: {
    textAlign: "center",
    fontSize: 14,
    color: "#b00020",
    paddingTop: 48,
    paddingHorizontal: 24,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(242,242,247,0.65)",
  },
  fab: {
    position: "absolute",
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: ACCENT,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  fabPlus: {
    color: "#fff",
    fontSize: 32,
    fontWeight: "300",
    marginTop: -2,
  },

  modalRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  sheet: {
    backgroundColor: CARD,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 12,
    maxHeight: "92%",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E5E7EB",
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: TEXT,
  },
  sheetClose: {
    fontSize: 22,
    color: MUTED,
    fontWeight: "600",
    paddingHorizontal: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: MUTED,
    marginBottom: 6,
  },
  coverPick: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#EEF0F3",
    marginBottom: 8,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderStyle: "dashed",
  },
  coverPickImg: {
    width: "100%",
    height: "100%",
  },
  coverPickHint: {
    color: MUTED,
    fontSize: 15,
  },
  removeCover: {
    color: ACCENT,
    fontWeight: "600",
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: TEXT,
    marginBottom: 14,
    backgroundColor: "#FAFAFA",
  },
  priceRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  priceChip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
    backgroundColor: "#FAFAFA",
  },
  priceChipOn: {
    borderColor: ACCENT,
    backgroundColor: "rgba(157,34,53,0.08)",
  },
  priceChipText: {
    fontSize: 15,
    fontWeight: "600",
    color: MUTED,
  },
  priceChipTextOn: {
    color: ACCENT,
  },
  postBtn: {
    backgroundColor: ACCENT,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
    marginBottom: 8,
  },
  postBtnDisabled: {
    opacity: 0.7,
  },
  postBtnText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
  },
});

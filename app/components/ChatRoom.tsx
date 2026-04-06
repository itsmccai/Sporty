import { useAuth } from "@/providers/AuthProvider";
import {
  type ChatMessage,
  sendChatMessage,
  subscribeMessages,
} from "@/lib/chatMessages";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const ACCENT = "#9D2235";
const BG = "#ECE5DD";
const BUBBLE_MINE = "#DCF8C6";
const BUBBLE_OTHER = "#fff";

type Props = {
  chatId: string;
};

export function ChatRoom({ chatId }: Props) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [listenError, setListenError] = useState<string | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    if (!chatId) {
      setLoading(false);
      return;
    }
    setListenError(null);
    const unsub = subscribeMessages(
      chatId,
      (list) => {
        setMessages(list);
        setLoading(false);
        setListenError(null);
      },
      (err) => {
        setLoading(false);
        const msg =
          err && typeof err === "object" && "message" in err
            ? String((err as { message: string }).message)
            : "Failed to load messages";
        setListenError(msg);
      }
    );
    return () => unsub();
  }, [chatId]);

  const onSend = async () => {
    if (!user || !input.trim() || sending) return;
    setSending(true);
    try {
      await sendChatMessage(chatId, user.uid, input);
      setInput("");
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Send failed");
    } finally {
      setSending(false);
    }
  };

  if (!user) {
    return (
      <View style={styles.centered}>
        <Text style={styles.muted}>Sign in to chat</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 88 : 0}
    >
      {listenError ? (
        <View style={[styles.centered, styles.errorBox]}>
          <Text style={styles.errorText}>{listenError}</Text>
          <Text style={styles.errorHint}>
            若是权限错误，请在 Firebase 控制台发布项目里的 firestore.rules。
          </Text>
        </View>
      ) : loading ? (
        <View style={styles.centered}>
          <ActivityIndicator />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={() =>
            listRef.current?.scrollToEnd({ animated: false })
          }
          renderItem={({ item }) => {
            const mine = item.senderId === user.uid;
            return (
              <View
                style={[
                  styles.row,
                  mine ? styles.rowMine : styles.rowOther,
                ]}
              >
                <View
                  style={[
                    styles.bubble,
                    mine ? styles.bubbleMine : styles.bubbleOther,
                  ]}
                >
                  <Text style={styles.bubbleText}>{item.text}</Text>
                  {item.createdAt ? (
                    <Text style={styles.time}>
                      {item.createdAt.toLocaleTimeString(undefined, {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <Text style={styles.empty}>No messages yet. Say hi.</Text>
          }
        />
      )}

      <View
        style={[
          styles.inputBar,
          { paddingBottom: Math.max(insets.bottom, 8) },
        ]}
      >
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Message"
          placeholderTextColor="#999"
          multiline
          maxLength={2000}
        />
        <Pressable
          style={[styles.sendBtn, (!input.trim() || sending) && styles.sendOff]}
          onPress={onSend}
          disabled={!input.trim() || sending}
        >
          {sending ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.sendText}>Send</Text>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: BG },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  muted: { color: "#6b7280" },
  listContent: { padding: 12, paddingBottom: 8 },
  row: { marginBottom: 8, maxWidth: "100%" },
  rowMine: { alignItems: "flex-end" },
  rowOther: { alignItems: "flex-start" },
  bubble: {
    maxWidth: "82%",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bubbleMine: { backgroundColor: BUBBLE_MINE },
  bubbleOther: { backgroundColor: BUBBLE_OTHER },
  bubbleText: { fontSize: 16, color: "#111" },
  time: { fontSize: 11, color: "#666", marginTop: 4, alignSelf: "flex-end" },
  empty: { textAlign: "center", color: "#888", marginTop: 40 },
  errorBox: { paddingHorizontal: 24 },
  errorText: { color: "#b00020", textAlign: "center", fontSize: 15, marginBottom: 12 },
  errorHint: { color: "#6b7280", textAlign: "center", fontSize: 13, lineHeight: 20 },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 10,
    paddingTop: 8,
    backgroundColor: "#f6f6f6",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#ccc",
  },
  input: {
    flex: 1,
    maxHeight: 100,
    minHeight: 40,
    backgroundColor: "#fff",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
    marginRight: 8,
  },
  sendBtn: {
    backgroundColor: ACCENT,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 2,
  },
  sendOff: { opacity: 0.5 },
  sendText: { color: "#fff", fontWeight: "700" },
});

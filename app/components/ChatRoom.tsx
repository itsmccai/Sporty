import { sendChatMessage, subscribeMessages } from "@/lib/chatMessages";
import { useAuth } from "@/providers/AuthProvider";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Text } from "react-native-paper";

export function ChatRoom({ chatId }: { chatId: string }) 
{
  // 用户信息
  const { user } = useAuth();
  // 消息列表
  const [messages, setMessages] = useState<any[]>([]);
  // 输入框
  const [input, setInput] = useState("");
  // 加载状态
  const [loading, setLoading] = useState(true);

  // 监听消息
  useEffect(() => {
    if (!chatId) return;
    
    return subscribeMessages(chatId, (list) => 
    {
      setMessages(list); // 设置消息列表
      setLoading(false); // 设置加载状态
    });
  }, [chatId]);

  // 发送消息
  const onSend = async () => 
    {
      // 空值判断
    if (!input.trim() || !user) return;
    const text = input;
    setInput(""); // 先清空
    // 发送消息
    await sendChatMessage(chatId, user.uid, text);
  };

  if (loading) return <ActivityIndicator style={{ marginTop: 50 }} />;

  return (
    <KeyboardAvoidingView 
      style={{ flex: 1, backgroundColor: '#F5F5F5' }} 
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={90}
    >
      <FlatList
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: 10 }}
        // 关键：inverted 让列表从下往上排，新消息永远在最底
        // 注意：这需要你的 subscribeMessages 返回的 list 是按时间倒序排好的
        renderItem={({ item }) => {
          const isMine = item.senderId === user?.uid;
          return (
            <View style={[styles.row, isMine ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }]}>
              <View style={[styles.bubble, isMine ? styles.myBubble : styles.otherBubble]}>
                <Text style={{ color: isMine ? '#fff' : '#000' }}>{item.text}</Text>
              </View>
            </View>
          );
        }}
      />

      {/* 输入栏 */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Type a message..."
        />
        <Pressable onPress={onSend} style={styles.sendBtn}>
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>Send</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  row: { width: '100%', marginBottom: 10 },
  bubble: { padding: 10, borderRadius: 15, maxWidth: '80%' },
  myBubble: { backgroundColor: '#9D2235' },
  otherBubble: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#DDD' },
  inputBar: { flexDirection: 'row', padding: 10, backgroundColor: '#fff', alignItems: 'center' },
  input: { flex: 1, backgroundColor: '#EEE', borderRadius: 20, paddingHorizontal: 15, height: 40 },
  sendBtn: { marginLeft: 10, backgroundColor: '#9D2235', padding: 10, borderRadius: 20 }
});
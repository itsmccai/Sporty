import { ChatRoom } from "@/app/components/ChatRoom";
import { chatIdFor } from "@/lib/chatMessages";
import { auth, db } from "@/lib/firebase";
import { Stack, useLocalSearchParams } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

export default function PeerChatScreen() {
  // 1. 获取 URL 里的参数
  const { peerId } = useLocalSearchParams<{ peerId: string }>();
  const uid = auth.currentUser?.uid;
  
  const [title, setTitle] = useState("Chat");
  const [loading, setLoading] = useState(true);

  // 2. 生成唯一的聊天 ID (由两个用户的 UID 组合而成)
  const chatId = uid && peerId ? chatIdFor(uid, peerId) : "";

  // 3. 查一下对方的名字，用来显示在顶部标题栏
  useEffect(() => {
    if (!peerId) return;
    
    getDoc(doc(db, "users", peerId)).then((snap) => {
      const data = snap.data();
      if (data) {
        setTitle(data.nickname || "User");
      }
      setLoading(false);
    });
  }, [peerId]);

  // 加载中转圈圈
  if (loading) return <ActivityIndicator style={{ marginTop: 50 }} />;

  return (
    <View style={styles.screen}>
      {/* 动态设置页面顶部的名字 */}
      <Stack.Screen options={{ title: title }} />
      
      {/* 渲染聊天房间，传入 chatId 即可 */}
      {chatId ? <ChatRoom chatId={chatId} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { 
    flex: 1, 
    backgroundColor: "#F5F5F5" 
  }
});
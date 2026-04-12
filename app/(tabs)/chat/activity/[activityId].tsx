import { ChatRoom } from "@/app/components/ChatRoom";
import { activityGroupChatId } from "@/lib/chatMessages";
import { db } from "@/lib/firebase";
import { Stack, useLocalSearchParams } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

export default function ActivityGroupChatScreen() {
  // 1. 获取活动 ID
  const { activityId } = useLocalSearchParams<{ activityId: string }>();
  const id = Array.isArray(activityId) ? activityId[0] : activityId;
  
  // 2. 获取群聊 ID
  const chatId = id ? activityGroupChatId(id) : "";

  const [title, setTitle] = useState("Group Chat");
  const [loading, setLoading] = useState(true);

  // 3. 个活动标题
  useEffect(() => 
  {
    if (!id) return;
    
    getDoc(doc(db, "activities", id)).then((snap) => 
    {
      const data = snap.data();
      if (data && data.title) 
      {
        setTitle(data.title);
      }
      
      setLoading(false);
    });
  }, [id]);

  if (loading) return <ActivityIndicator style={{ marginTop: 50 }} />;

  return (
    <View style={styles.screen}>
      {/* 顶部标题栏 */}
      <Stack.Screen options={{ title: title }} />
      
      {/* 进入聊天室 */}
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
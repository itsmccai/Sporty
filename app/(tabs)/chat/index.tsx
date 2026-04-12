import { auth, db } from "@/lib/firebase";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { collection, doc, getDoc, onSnapshot, query, where } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

export default function ChatListScreen() {
  // 路由 
  const router = useRouter();
  // 聊天信息
  const [chats, setChats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const uid = auth.currentUser?.uid;

  useEffect(() => 
    {
    if (!uid) return;

    const q = query(
      collection(db, "chats"),
      where("participants", "array-contains", uid)
    );

    const unsub = onSnapshot(q, async (snap) => 
      {
      // 获取所有聊天信息
      const rawChats = snap.docs.map(d => 
        {
        // 获取聊天信息
        const data = d.data();
        return {
          id: d.id,
          chatType: data.chatType,
          participants: data.participants,
          activityId: data.activityId,
          activityTitle: data.activityTitle,
          photoUrl: data.photoUrl,
          updatedAt: data.updatedAt
        };
      });
      
      // 更新私聊信息
      const updatedChats = await Promise.all(rawChats.map(async (chat: any) => 
        {
          // 如果是活动聊天，则返回聊天信息
        if (chat.chatType === "activity") { return chat; }
        // 获取对方 ID
        const peerId = chat.participants.find((p: string) => p !== uid);
        // 如果对方 ID 不存在，则返回聊天信息
        if (!peerId) { return chat; }
        // 获取对方信息
        const uSnap = await getDoc(doc(db, "users", peerId));
        // 如果对方信息存在
        if (uSnap.exists()) 
        {
          // 获取对方信息
          const ud = uSnap.data();
          return {
            id: chat.id,
            chatType: chat.chatType,
            participants: chat.participants,
            updatedAt: chat.updatedAt,
            peerId: peerId,
            displayTitle: ud.nickname || "User",
            displayPhoto: ud.photoUrl || (ud.photoUrls && ud.photoUrls[0]) || null
          };
        }
        return chat;
      }));

      // 按时间排序
      updatedChats.sort((a: any, b: any) => 
      {
        // 获取时间
        const timeA = a.updatedAt?.seconds || 0;
        const timeB = b.updatedAt?.seconds || 0;
        // 按时间排序
        return timeB - timeA;
      });
      // 设置聊天信息
      setChats(updatedChats);
      setLoading(false);
    });

    return unsub;
  }, [uid]);
  // 渲染聊天信息
  const renderItem = ({ item }: { item: any }) => 
    {
    // 是否是活动聊天
    const isActivity = item.chatType === "activity";
    // 获取标题
    const title = isActivity ? item.activityTitle : item.displayTitle;
    // 获取照片
    const photo = isActivity ? item.photoUrl : item.displayPhoto;
    // 获取目标路径
    const targetPath = isActivity 
      ? `/(tabs)/chat/activity/${item.activityId}` // 活动聊天
      : `/(tabs)/chat/${item.peerId}`; // 私聊聊天
    // 返回聊天信息
    return (
      // 点击聊天信息
      <Pressable style={styles.chatRow} onPress={() => router.push(targetPath as any)}>
        <View style={[styles.avatar, isActivity && styles.activityAvatar]}>
          {photo ? (
            <Image source={{ uri: photo }} style={styles.img} />
          ) : (
            <Text style={styles.avatarText}>{title ? title.charAt(0).toUpperCase() : "?"}</Text>
          )}
        </View>

        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>
            {title || "Chat"}
            </Text>
          <Text style={styles.subText} numberOfLines={1}>
            {isActivity ? "Activity Group" : "Private Chat"}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.screen}>
      <Pressable style={styles.chatRow} onPress={() => router.push("/(tabs)/chat/leaderboard")}>
        <View style={[styles.avatar, { backgroundColor: '#9d2235' }]}>
          <Text style={styles.avatarText}>🔥</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.title}>Step Leaderboard</Text>
          <Text style={styles.subText}>See how many steps your friends walked</Text>
        </View>
      </Pressable>

      <View style={styles.line} />

      {loading ? (
        <ActivityIndicator style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={chats}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListEmptyComponent={<Text style={styles.empty}>No messages yet.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  chatRow: { flexDirection: "row", padding: 15, alignItems: "center", borderBottomWidth: 0.5, borderColor: "#eee" },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: "#E0E0E0", justifyContent: "center", alignItems: "center", overflow: 'hidden' },
  activityAvatar: { borderRadius: 12, backgroundColor: "#10aeff" },
  img: { width: "100%", height: "100%" },
  avatarText: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  info: { marginLeft: 15, flex: 1 },
  title: { fontSize: 17, fontWeight: "600", color: "#000" },
  subText: { fontSize: 14, color: "#888", marginTop: 4 },
  line: { height: 8, backgroundColor: "#f2f2f7" },
  empty: { textAlign: "center", marginTop: 40, color: "#999" }
});
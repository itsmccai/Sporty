import { auth, db } from "@/lib/firebase";
import { Image } from "expo-image";
import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

export default function StepLeaderboardScreen() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // 1. 获取排行榜数据
  const loadLeaderboard = async () => {
    try {
      // 逻辑简化：直接从 users 表按步数排序拿前 20 名
      const q = query(
        collection(db, "users"), 
        orderBy("stepsToday", "desc"), 
        limit(20)
      );
      
      const snap = await getDocs(q);
      const list = snap.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      setUsers(list);
    } catch (e) {
      console.log("Load rank error:", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadLeaderboard();
  }, []);

  return (
    <ScrollView 
      style={styles.screen}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => {
          setRefreshing(true);
          loadLeaderboard();
        }} />
      }
    >
      <Text style={styles.title}>Step Leaderboard</Text>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 50 }} />
      ) : (
        users.map((item, index) => (
          <View key={item.id} style={styles.row}>
            {/* 名次 */}
            <Text style={styles.rankNum}>{index + 1}</Text>
            
            {/* 头像 */}
            <Image 
              source={{ uri: item.photoUrl || 'https://via.placeholder.com/150' }} 
              style={styles.avatar} 
            />

            {/* 名字和步数 */}
            <View style={styles.info}>
              <Text style={styles.name}>
                {item.nickname || "Anonymous"} 
                {item.id === auth.currentUser?.uid ? " (Me)" : ""}
              </Text>
              <Text style={styles.steps}>{item.stepsToday || 0} steps</Text>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  title: { fontSize: 24, fontWeight: "bold", margin: 20 },
  row: { 
    flexDirection: "row", 
    alignItems: "center", 
    padding: 15, 
    borderBottomWidth: 1, 
    borderColor: "#eee" 
  },
  rankNum: { width: 30, fontSize: 18, fontWeight: "bold", color: "#9d2235" },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: "#eee" },
  info: { marginLeft: 15 },
  name: { fontSize: 16, fontWeight: "600" },
  steps: { fontSize: 14, color: "#666" }
});
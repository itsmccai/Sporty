  import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Button, Text } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";

  // Firebase 核心
  import { auth, db, storage } from "@/lib/firebase";
import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";

  export default function ActivityTab() {
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const { uid } = auth.currentUser || {};

    // 基础状态
    const [activities, setActivities] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    //form state
    const [title, setTitle] = useState("");
    const [sport, setSport] = useState("");
    const [location, setLocation] = useState("");
    const [time, setTime] = useState("");
    const [price, setPrice] = useState("");
    const [cover, setCover] = useState(""); 

    // 监听活动列表 
    useEffect(() => 
    {
      const q = query(collection(db, "activities"), orderBy("createdAt", "desc"));
      const unsub = onSnapshot(q, (snap) => {
        setActivities(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      });
      return unsub;
    }, []);

    //  发布活动
    const handlePost = async () => 
    {
      //空值判断
      if (!uid) return Alert.alert("Error", "Please sign in first.");
      if (!title.trim()) return Alert.alert("Tip", "Title is required.");
      
      //loading
      setSubmitting(true);
      try {
        let photoUrl = "";
        if (cover) {
          const res = await fetch(cover);
          const blob = await res.blob();
          const fileRef = ref(storage, `covers/${Date.now()}.jpg`);
          await uploadBytes(fileRef, blob);
          photoUrl = await getDownloadURL(fileRef);
        }

        // 添加活动文档
        const actRef = await addDoc(collection(db, "activities"), {
          title: title.trim(),
          sport: sport.trim(),
          location: location.trim(),
          time: time.trim(),
          price: price || "Free",
          photoUrl: photoUrl,
          hostUid: uid,
          participants: [uid],
          createdAt: serverTimestamp(),
        });

        // 同步创建群聊
        await setDoc(doc(db, "chats", `group_${actRef.id}`), 
        {
          chatType: "activity",
          activityId: actRef.id,
          activityTitle: title,
          participants: [uid],
          updatedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
        });

        // 关闭并重置
        setModalOpen(false);
        setTitle(""); setSport(""); setLocation(""); setTime(""); setPrice(""); setCover("");
      } catch (e) {
        Alert.alert("Failed", "Post activity failed.");
      } finally {
        setSubmitting(false);
      }
    };

    // 加入活动
    const handleJoin = async (activity: any) => {
      if (!uid) return Alert.alert("Error", "Please sign in first.");

      try {
        const chatDocId = `group_${activity.id}`;
        // 更新活动参与名单
        await updateDoc(doc(db, "activities", activity.id), {
          participants: arrayUnion(uid),
        });

        // 加入聊天室 
        await setDoc(doc(db, "chats", chatDocId), {
          chatType: "activity",
          activityId: activity.id,
          activityTitle: activity.title,
          participants: arrayUnion(uid),
          updatedAt: serverTimestamp(),
        }, { merge: true });

        Alert.alert("Success", "Joined!");
      } catch (e) {
        Alert.alert("Error", "Join failed.");
      }
    };

    return (
      <View style={[styles.screen, { paddingTop: insets.top + 10 }]}>
        
        {/* 活动列表展示 */}
        <FlatList
          data={activities}
          ListHeaderComponent={<Text style={styles.header}>Explore</Text>} // 活动列表标题
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }} // 活动列表内容容器
          keyExtractor={(item) => item.id} // 活动列表项唯一标识
          renderItem={({ item }) => {
            const isJoined = item.participants?.includes(uid); // 是否已加入
            const isHost = item.hostUid === uid; // 是否是host

            return (
              <View style={styles.card}>
                <Pressable onPress={() => router.push(`/activity/${item.id}`)}>
                  {item.photoUrl && <Image source={{ uri: item.photoUrl }} style={styles.cardImg} />}
                  <View style={styles.cardBody}>
                    <Text style={styles.cardTitle}>{item.title}</Text>
                    <Text style={styles.cardMeta}>{item.sport} · {item.time}</Text>
                    <Text style={styles.cardPrice}>
                      {item.price === "Free" ? "Free" : `¥${item.price}`}
                    </Text>
                  </View>
                </Pressable>

                {!isHost && !isJoined && (
                  <TouchableOpacity style={styles.joinBtn} onPress={() => handleJoin(item)}>
                    <Text style={styles.joinText}>Join Now</Text>
                  </TouchableOpacity>
                )}
                {(isHost || isJoined) && (
                  <View style={styles.joinedBadge}>
                    <Text style={{ color: "#999" }}>Already Joined</Text>
                  </View>
                )}
              </View>
            );
          }}
        />

        {/* 悬浮发布按钮 (FAB) */}
        <TouchableOpacity style={styles.fab} onPress={() => setModalOpen(true)}>
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>

        {/* 发布活动的 Modal */}
        <Modal visible={modalOpen} animationType="slide">
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
            <ScrollView style={styles.modalScroll}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>New Activity</Text>
                <TouchableOpacity onPress={() => setModalOpen(false)}>
                  <Text style={{ fontSize: 24 }}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* 图片预览与选择 */}
              <TouchableOpacity 
                style={styles.imageBtn} 
                onPress={async () => {
                  const res = await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, aspect: [16, 9] });
                  if (!res.canceled) setCover(res.assets[0].uri);
                }}
              >
                {cover ? (
                  <Image source={{ uri: cover }} style={{ flex: 1 }} />
                ) : (
                  <Text style={{ color: "#999" }}>Select Cover Image</Text>
                )}
              </TouchableOpacity>

              <TextInput placeholder="Title" style={styles.input} value={title} onChangeText={setTitle} />
              <TextInput placeholder="Sport" style={styles.input} value={sport} onChangeText={setSport} />
              <TextInput placeholder="Location" style={styles.input} value={location} onChangeText={setLocation} />
              <TextInput placeholder="Time" style={styles.input} value={time} onChangeText={setTime} />
              <TextInput placeholder="Entry Fee (¥)" style={styles.input} value={price} onChangeText={setPrice} keyboardType="numeric" />

              <Button mode="contained" onPress={handlePost} loading={submitting} style={styles.postBtn}>
                Post Activity
              </Button>
            </ScrollView>
          </KeyboardAvoidingView>
        </Modal>
      </View>
    );
  }

  const styles = StyleSheet.create({
    // 基础背景色，带一点点灰
    screen: { flex: 1, backgroundColor: "#F9FAFB" },
    header: { fontSize: 28, fontWeight: "bold", marginVertical: 20 },
    // 列表卡片容器
    card: { backgroundColor: "#fff", borderRadius: 16, marginBottom: 15, overflow: 'hidden', elevation: 2 },
    // 活动封面图，固定高度
    cardImg: { width: '100%', height: 160 },
    // 卡片文字内容的内边距
    cardBody: { padding: 15 },
    cardTitle: { fontSize: 18, fontWeight: 'bold' },
    // 次要信心
    cardMeta: { color: '#666', marginTop: 4 },
    // 价格
    cardPrice: { color: '#9D2235', fontWeight: 'bold', marginTop: 8 },
    
    // 未加入按钮
    joinBtn: { backgroundColor: '#9D2235', padding: 12, alignItems: 'center' },
    joinText: { color: '#fff', fontWeight: 'bold' },
    // 已加入状态：grey、
    joinedBadge: { padding: 12, alignItems: 'center', backgroundColor: '#f0f0f0' },
    
    // 红色“+”
    fab: { 
      position: 'absolute', right: 20, bottom: 30, 
      width: 60, height: 60, borderRadius: 30, 
      backgroundColor: '#9D2235', justifyContent: 'center', alignItems: 'center', 
      zIndex: 10 
    },
    fabText: { color: '#fff', fontSize: 32 },
    
    // 发布弹窗的滚动区域
    modalScroll: { flex: 1, padding: 25, marginTop: 40 },
    // 弹窗顶部的标题栏
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 24, fontWeight: 'bold' },
    
    // 上传图片
    imageBtn: { 
      width: '100%', height: 180, backgroundColor: '#EEE', borderRadius: 12, 
      justifyContent: 'center', alignItems: 'center', marginBottom: 15, overflow: 'hidden' 
    },
    input: { borderBottomWidth: 1, borderColor: '#DDD', paddingVertical: 10, marginBottom: 15, fontSize: 16 },
    postBtn: { backgroundColor: '#9D2235', borderRadius: 10, marginTop: 10 }
  });
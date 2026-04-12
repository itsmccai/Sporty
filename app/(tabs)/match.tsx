import { Image } from "expo-image";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Dimensions, StyleSheet, TouchableOpacity, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { Chip, Text } from "react-native-paper";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Firebase 相关
import { auth, db } from "@/lib/firebase";
import { recordSwipe } from "@/lib/matchmaking";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";

//ref： https://www.youtube.com/watch?v=m3KqkvqfI48
//pan： https://www.youtube.com/watch?v=xPbRsca_l7c

const { width } = Dimensions.get("window");
const CARD_WIDTH = width - 40;
const CARD_HEIGHT = 450;
const SWIPE_LIMIT = width * 0.3;

export default function MatchTab() 
{
  const insets = useSafeAreaInsets();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  // 把没滑过的人全拿回来
  const loadProfiles = async () => 
  {
    const currentUser = auth.currentUser;
    if (currentUser == null) 
    {
      return;
    }

    setLoading(true);
    try 
    {
      // 1. 获取我自己滑过的人的 ID 列表
      const mySnap = await getDoc(doc(db, "users", currentUser.uid));
      let swipedUserIds = [];
      if (mySnap.exists()) 
      {
        const myData = mySnap.data();
        if (myData.swipedUserIds) 
        {
          swipedUserIds = myData.swipedUserIds;
        }
      }

      // 2. 查询所有已经完成注册的用户
      const q = query(collection(db, "users"), where("onboardingCompleted", "==", true));
      const snap = await getDocs(q);
  
      const list: any[] = [];
      
      // 3. 遍历所有找到的用户资料
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        const userId = docSnap.id;

        // 用第一张当封面
        let primaryPhoto = null;
        primaryPhoto = data.photoUrls[0];

        // filter
        // non self
        if (userId != currentUser.uid) 
        {
          // 之前没滑过这个人 index -1 is not in this list
          if (swipedUserIds.indexOf(userId) == -1) 
          {
            if (primaryPhoto != null) 
            {
              
              // 计算年龄
              let age = "0";
              if (data.birthday) {
                const now = new Date();
                const birth = new Date(data.birthday);
                age = (now.getFullYear() - birth.getFullYear()).toString();
              }

              // 把整理好的资料塞进列表
              list.push(
              {
                id: userId,
                nickname: data.nickname || "陌生人",
                gender: data.gender || "male",
                photoUrl: primaryPhoto,
                age: age,
              });
            }
          }
        }
      });

      setProfiles(list);
    } 
    catch (e) 
    {
      console.log("load failed:", e);
    } 
    finally 
    {
      setLoading(false);
    }
  };

  // 页面第一次加载
  useEffect(() => 
  {
    loadProfiles();
  }, []);

  // 根据filter文字来进行筛选
  let displayList: any[] = [];
  if (filter == "all") 
  {
    displayList = profiles;
  } 
  else 
  {
    for (let i = 0; i < profiles.length; i++) 
    {
      const p = profiles[i];
      if (p.gender == filter) 
      {
        displayList.push(p);
      }
    }
  }

  // 永远只看列表里的第一张卡片
  const currentTop = displayList[0];

  // 处理滑动动作
  const handleSwipe = async (direction: "left" | "right") => 
  {
    if (currentTop == null) return;
    const targetId = currentTop.id;

    // 从本地 profiles 删掉这个card

    const newList = [];
    for (let j = 0; j < profiles.length; j++) 
    {
      if (profiles[j].id != targetId) 
      {
        newList.push(profiles[j]);
      }
    }
    setProfiles(newList);

    // 后台记录滑卡结果，不需要等它返回，直接让用户滑下一张
    try 
    {
      await recordSwipe(auth.currentUser!.uid, targetId, direction);
    } 
    catch (e) 
    {
      console.log("后台记录失败:", e);
    }
  };

  if (loading) {
    return <ActivityIndicator style={{ flex: 1 }} />;
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 20 }]}>
      <View style={{ paddingHorizontal: 20 }}>
        <Text style={styles.title}>Find</Text>
        
        {/* gender filter */}
        <View style={styles.filterBar}>
          {['all', 'male', 'female'].map((type) => 
          {
            const isSelected = filter == type;
            return (
              <Chip
                key={type}
                selected={isSelected}
                onPress={() => setFilter(type)}
                style={[styles.chip, isSelected && styles.activeChip]}
                textStyle={{ color: isSelected ? '#fff' : '#666' }}
              >
                {type == 'all' ? 'All' : type == 'male' ? 'Male' : 'Female'}
              </Chip>
            );
          })}
        </View>
      </View>

      <View style={styles.cardArea}>
        {currentTop ? (
          <StudentSwipeCard
            key={currentTop.id} 
            profile={currentTop}
            onSwipe={handleSwipe}
          />
        ) : (
          <View style={styles.empty}>
            <Text style={{ color: '#999' }}>No One Nearby</Text>
            <TouchableOpacity onPress={loadProfiles} style={styles.refreshBtn}>
              <Text style={{ color: '#fff' }}>Find Again</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

// card component
function StudentSwipeCard({ profile, onSwipe }: { profile: any, onSwipe: (d: any) => void }) 
{
  //初始位置 xy 为 0，0
  const x = useSharedValue(0);
  const y = useSharedValue(0);

  const cardStyle = useAnimatedStyle(() => 
  {
    return {
      transform: [
        { translateX: x.value },
        { translateY: y.value },
        { rotate: (x.value / width) * 15 + "deg" } // 旋转效果
      ]
    };
  });

  const gesture = Gesture.Pan()
    .onUpdate((e) => 
    {
      x.value = e.translationX;
      y.value = e.translationY * 0.2; // 上下移动加点阻尼
    })
    .onEnd(() => 
    {
      // 超过阈值就滑走
      //记录left 和 right
      if (x.value > SWIPE_LIMIT) 
      {
        runOnJS(onSwipe)("right");
      } 
      else if (x.value < -SWIPE_LIMIT) 
      {
        runOnJS(onSwipe)("left");
      } 
      else 
      {
        // 没超过就弹回原位
        x.value = withSpring(0);
        y.value = withSpring(0);
      }
    });

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.card, cardStyle]}>
        <Image source={{ uri: profile.photoUrl }} style={styles.image} contentFit="cover" />
        <View style={styles.info}>
          <Text style={styles.name}>{profile.nickname}, {profile.age}</Text>
          <Text style={styles.genderTag}>{profile.gender == 'male' ? '♂ Male' : '♀ Female'}</Text>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#fff" },
  title: { fontSize: 28, fontWeight: "bold", marginBottom: 15 },
  filterBar: { flexDirection: "row", gap: 10, marginBottom: 20 },
  chip: { backgroundColor: "#f0f0f0", borderRadius: 20 },
  activeChip: { backgroundColor: "#9D2235" },
  cardArea: { flex: 1, alignItems: "center", justifyContent: "center" },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    backgroundColor: "#fff",
    borderRadius: 20,
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    overflow: "hidden",
  },
  image: { width: "100%", height: "80%" },
  info: { padding: 15 },
  name: { fontSize: 22, fontWeight: "bold" },
  genderTag: { color: "#9D2235", marginTop: 5, fontWeight: "600" },
  empty: { alignItems: "center" },
  refreshBtn: {
    marginTop: 15,
    backgroundColor: "#9D2235",
    paddingVertical: 10,
    paddingHorizontal: 25,
    borderRadius: 12,
  }
});
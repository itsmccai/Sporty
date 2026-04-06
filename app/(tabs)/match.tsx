import { db } from "@/lib/firebase";
import { recordSwipe } from "@/lib/matchmaking";
import { useAuth } from "@/providers/AuthProvider";
import { Image } from "expo-image";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { Chip, Text } from "react-native-paper";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width, height } = Dimensions.get("window");
const CARD_WIDTH = width - 48;
const CARD_HEIGHT = Math.min(height * 0.56, 440);
const SWIPE_LIMIT = width * 0.28;

export default function MatchTab() {
  const insets = useSafeAreaInsets();
  const { user, loading: authLoading } = useAuth();

  const [profiles, setProfiles] = useState<any[]>([]);
  const [showList, setShowList] = useState<any[]>([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProfiles = async () => {
    if (!user) {
      setProfiles([]);
      setShowList([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const mySnap = await getDoc(doc(db, "users", user.uid));
      const swipedUserIds = mySnap.data()?.swipedUserIds || [];

      const q = query(
        collection(db, "users"),
        where("onboardingCompleted", "==", true)
      );
      const snap = await getDocs(q);

      const arr: any[] = [];

      snap.forEach((docSnap) => {
        const data = docSnap.data();

        if (docSnap.id === user.uid) return;
        if (swipedUserIds.includes(docSnap.id)) return;
        if (!data.photoUrls || !data.photoUrls[0]) return;

        let age = null;
        if (data.birthday) {
          const birth = new Date(data.birthday);
          const now = new Date();
          age = now.getFullYear() - birth.getFullYear();

          if (
            now.getMonth() < birth.getMonth() ||
            (now.getMonth() === birth.getMonth() &&
              now.getDate() < birth.getDate())
          ) {
            age--;
          }
        }

        arr.push({
          id: docSnap.id,
          nickname: data.nickname || "User",
          gender: data.gender === "female" ? "female" : "male",
          age,
          photoUrl: data.photoUrls[0],
          height: data.height,
          weight: data.weight,
        });
      });

      setProfiles(arr);
    } catch (e: any) {
      setError(e.message || "Failed to load profiles");
      setProfiles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      loadProfiles();
    }
  }, [authLoading]);

  useEffect(() => {
    let arr = [...profiles];

    if (filter !== "all") {
      arr = arr.filter((item) => item.gender === filter);
    }

    setShowList(arr);
  }, [profiles, filter]);

  const topProfile = showList[0];

  if (authLoading) {
    return (
      <View style={[styles.screen, styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[styles.screen, styles.center, { paddingTop: insets.top }]}>
        <Text>Sign in to see matches.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <Text variant="headlineSmall" style={styles.title}>
        Match
      </Text>
      <Text style={styles.subTitle}>Swipe left to skip, right to like</Text>

      <View style={styles.chips}>
        <Chip selected={filter === "all"} onPress={() => setFilter("all")}>
          All
        </Chip>
        <Chip selected={filter === "male"} onPress={() => setFilter("male")}>
          Men
        </Chip>
        <Chip
          selected={filter === "female"}
          onPress={() => setFilter("female")}
        >
          Women
        </Chip>
      </View>

      <View style={styles.cardArea}>
        {loading ? (
          <ActivityIndicator size="large" />
        ) : error ? (
          <View style={styles.center}>
            <Text style={styles.error}>{error}</Text>
            <Pressable style={styles.reloadBtn} onPress={loadProfiles}>
              <Text style={styles.reloadText}>Retry</Text>
            </Pressable>
          </View>
        ) : !topProfile ? (
          <View style={styles.center}>
            <Text>No more users</Text>
            <Pressable style={styles.reloadBtn} onPress={loadProfiles}>
              <Text style={styles.reloadText}>Refresh</Text>
            </Pressable>
          </View>
        ) : (
          <StudentSwipeCard
            profile={topProfile}
            onSwipe={async (direction) => {
              try {
                await recordSwipe(user.uid, topProfile.id, direction);
              } catch {}

              setShowList((prev) => prev.slice(1));
            }}
          />
        )}
      </View>
    </View>
  );
}

function StudentSwipeCard({
  profile,
  onSwipe,
}: {
  profile: any;
  onSwipe: (direction: "left" | "right") => void;
}) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { rotate: `${translateX.value / 20}deg` },
      ],
    };
  });

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      translateX.value = e.translationX;
      translateY.value = e.translationY * 0.3;
    })
    .onEnd(() => {
      if (translateX.value > SWIPE_LIMIT) {
        runOnJS(onSwipe)("right");
      } else if (translateX.value < -SWIPE_LIMIT) {
        runOnJS(onSwipe)("left");
      } else {
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
      }
    });

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, animatedStyle]}>
        <Image
          source={{ uri: profile.photoUrl }}
          style={styles.photo}
          contentFit="cover"
        />
        <View style={styles.infoBox}>
          <Text variant="titleLarge" style={styles.name}>
            {profile.nickname}
            {profile.age ? `, ${profile.age}` : ""}
          </Text>
          <Text style={styles.gender}>
            {profile.gender === "male" ? "Male" : "Female"}
          </Text>
          {(profile.height || profile.weight) && (
            <Text style={styles.detail}>
              {profile.height ? `${profile.height} cm ` : ""}
              {profile.weight ? `${profile.weight} kg` : ""}
            </Text>
          )}
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FAFAFB",
    paddingHorizontal: 16,
  },
  center: {
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontWeight: "800",
    marginBottom: 4,
  },
  subTitle: {
    color: "#666",
    marginBottom: 12,
  },
  chips: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  cardArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    backgroundColor: "#fff",
    borderRadius: 18,
    overflow: "hidden",
  },
  photo: {
    width: "100%",
    height: "78%",
  },
  infoBox: {
    padding: 16,
  },
  name: {
    fontWeight: "800",
  },
  gender: {
    marginTop: 4,
    color: "#9D2235",
    fontWeight: "700",
  },
  detail: {
    marginTop: 8,
    color: "#666",
  },
  error: {
    color: "red",
    marginBottom: 12,
  },
  reloadBtn: {
    backgroundColor: "#9D2235",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 12,
  },
  reloadText: {
    color: "#fff",
    fontWeight: "700",
  },
});
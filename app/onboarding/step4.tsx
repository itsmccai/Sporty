import { auth, db } from "@/lib/firebase";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { doc, updateDoc } from "firebase/firestore";
import { useEffect, useRef, useState } from "react";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Button, Surface, Text } from "react-native-paper";

const ITEM_HEIGHT = 44;
const PICKER_HEIGHT = ITEM_HEIGHT * 5;

const HEIGHT_LIST = Array.from({ length: 151 }, (_, i) => 100 + i);
const WEIGHT_LIST = Array.from({ length: 171 }, (_, i) => 30 + i);

const RED = "#9D2235";
const DARK = "#1F2937";
const GRAY = "#6B7280";

function WheelPicker(
  {
  data,
  value,
  onChange,
}: 
{
  data: number[];
  value: number;
  onChange: (value: number) => void;
}) {
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    const index = data.findIndex((item) => item === value);
    const y = (index < 0 ? 0 : index) * ITEM_HEIGHT;

    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({ y, animated: false });
    }, 0);

    return () => clearTimeout(timer);
  }, [data, value]);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => 
    {
    const y = e.nativeEvent.contentOffset.y;
    const index = Math.round(y / ITEM_HEIGHT);
    const safeIndex = Math.max(0, Math.min(index, data.length - 1));
    onChange(data[safeIndex]);
  };

  return (
    <View style={styles.pickerBox}>
      <View style={styles.centerBox} pointerEvents="none" />
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        bounces={false}
        onMomentumScrollEnd={handleScrollEnd}
        contentContainerStyle={styles.pickerContent}
      >
        {data.map((item) => (
          <View key={item} style={styles.pickerItem}>
            <Text style={item === value ? styles.selectedText : styles.normalText}>
              {item}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export default function OnboardingStep4() {
  const params = useLocalSearchParams<{
    gender: string;
    year: string;
    month: string;
    day: string;
  }>();

  const [height, setHeight] = useState(175);
  const [weight, setWeight] = useState(70);
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    const user = auth.currentUser;

    if (!user) {
      router.replace("/landing");
      return;
    }

    setLoading(true);

    try {
      const birthday = new Date(
        parseInt(params.year || "2000", 10),
        parseInt(params.month || "1", 10) - 1,
        parseInt(params.day || "1", 10)
      ).toISOString();

      await updateDoc(doc(db, "users", user.uid), {
        gender: params.gender || "male",
        birthday: birthday,
        height: height,
        weight: weight,
      });

      router.push("./step5");
    } catch (error) {
      alert("Failed to save.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <LinearGradient
        colors={["rgba(157,34,53,0.18)", "rgba(157,34,53,0.05)", "transparent"]}
        locations={[0, 0.45, 1]}
        style={styles.topGlow}
        pointerEvents="none"
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.eyebrow}>ALMOST DONE</Text>
          <Text variant="headlineMedium" style={styles.title}>
            Your height and weight
          </Text>
          <Text style={styles.subtitle}>
            This helps personalize your experience.
          </Text>
        </View>

        <Surface style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Height</Text>
            <Text style={styles.value}>{height} cm</Text>
          </View>

          <WheelPicker data={HEIGHT_LIST} value={height} onChange={setHeight} />
        </Surface>

        <Surface style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Weight</Text>
            <Text style={styles.value}>{weight} kg</Text>
          </View>

          <WheelPicker data={WEIGHT_LIST} value={weight} onChange={setWeight} />
        </Surface>

        <Button
          mode="contained"
          onPress={handleContinue}
          loading={loading}
          disabled={loading}
          style={styles.continueButton}
        >
          Continue
        </Button>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FAFAFB",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 40,
  },
  topGlow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 220,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  backArrow: {
    fontSize: 20,
    color: DARK,
  },
  header: {
    marginBottom: 20,
  },
  eyebrow: {
    color: RED,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 6,
  },
  title: {
    color: DARK,
    fontWeight: "700",
    marginBottom: 6,
  },
  subtitle: {
    color: GRAY,
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    padding: 20,
    borderRadius: 20,
    marginBottom: 16,
    backgroundColor: "#fff",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  cardTitle: {
    fontWeight: "700",
    color: DARK,
  },
  value: {
    fontWeight: "700",
    color: RED,
  },
  pickerBox: {
    height: PICKER_HEIGHT,
    borderRadius: 16,
    backgroundColor: "#F8F9FB",
    overflow: "hidden",
  },
  centerBox: {
    position: "absolute",
    top: PICKER_HEIGHT / 2 - ITEM_HEIGHT / 2,
    left: 8,
    right: 8,
    height: ITEM_HEIGHT,
    borderRadius: 12,
    backgroundColor: "rgba(157,34,53,0.05)",
    borderWidth: 1,
    borderColor: "rgba(157,34,53,0.10)",
    zIndex: 1,
  },
  pickerContent: {
    paddingVertical: PICKER_HEIGHT / 2 - ITEM_HEIGHT / 2,
  },
  pickerItem: {
    height: ITEM_HEIGHT,
    justifyContent: "center",
    alignItems: "center",
  },
  normalText: {
    fontSize: 17,
    color: "#9CA3AF",
  },
  selectedText: {
    fontSize: 20,
    fontWeight: "700",
    color: DARK,
  },
  continueButton: {
    marginTop: 8,
    borderRadius: 16,
    backgroundColor: RED,
  },
});
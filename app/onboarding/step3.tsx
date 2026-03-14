import { auth, db } from "@/lib/firebase";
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
const VISIBLE_ITEMS = 5;
const WINDOW_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;

const HEIGHT_VALUES = Array.from({ length: 151 }, (_, i) => 100 + i);
const WEIGHT_VALUES = Array.from({ length: 171 }, (_, i) => 30 + i);

type PickerProps = {
  data: number[];
  selectedValue: number;
  onValueChange: (value: number) => void;
};

function WheelPicker({ data, selectedValue, onValueChange }: PickerProps) {
  const scrollRef = useRef<ScrollView>(null);

  const getIndexByValue = (value: number) => {
    const index = data.findIndex((item) => item === value);
    return index >= 0 ? index : 0;
  };

  useEffect(() => {
    const index = getIndexByValue(selectedValue);
    const y = index * ITEM_HEIGHT;
    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({ y, animated: false });
    }, 0);
    return () => clearTimeout(timer);
  }, [data, selectedValue]);

  const handleMomentumEnd = (
    e: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const y = e.nativeEvent.contentOffset.y;
    const index = Math.round(y / ITEM_HEIGHT);
    const clampedIndex = Math.max(0, Math.min(index, data.length - 1));
    const nextValue = data[clampedIndex];
    if (nextValue !== selectedValue) {
      onValueChange(nextValue);
    }
  };

  return (
    <View style={styles.pickerWrapper}>
      <View style={styles.centerHighlight} pointerEvents="none" />
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        snapToAlignment="start"
        decelerationRate="fast"
        bounces={false}
        overScrollMode="never"
        onMomentumScrollEnd={handleMomentumEnd}
        contentContainerStyle={styles.pickerContent}
      >
        {data.map((item) => {
          const isSelected = item === selectedValue;
          return (
            <View key={item} style={styles.pickerItem}>
              <Text
                style={
                  isSelected
                    ? styles.pickerItemSelected
                    : styles.pickerItemText
                }
              >
                {item}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

export default function OnboardingStep3() {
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
      router.replace("/landing" as never);
      return;
    }

    setLoading(true);

    try {
      const birthday = new Date(
        parseInt(params.year ?? "2000", 10),
        parseInt(params.month ?? "1", 10) - 1,
        parseInt(params.day ?? "1", 10)
      ).toISOString();

      await updateDoc(doc(db, "users", user.uid), {
        gender: params.gender ?? "male",
        birthday,
        height,
        weight,
        onboardingCompleted: true,
      });

      router.replace("/(tabs)" as never);
    } catch (e) {
      alert("Failed to save. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.back()}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      >
        <Text style={styles.backArrow}>←</Text>
      </TouchableOpacity>

      <Text variant="headlineMedium" style={styles.title}>
        What's your build like?
      </Text>

      <Surface style={styles.card}>
        <Text variant="labelLarge" style={styles.cardTitle}>
          Height
        </Text>
        <View style={styles.pickerRow}>
          <WheelPicker
            data={HEIGHT_VALUES}
            selectedValue={height}
            onValueChange={setHeight}
          />
          <Text variant="titleMedium" style={styles.valueText}>
            {height}.0 cm
          </Text>
        </View>
      </Surface>

      <Surface style={styles.card}>
        <Text variant="labelLarge" style={styles.cardTitle}>
          Weight
        </Text>
        <View style={styles.pickerRow}>
          <WheelPicker
            data={WEIGHT_VALUES}
            selectedValue={weight}
            onValueChange={setWeight}
          />
          <Text variant="titleMedium" style={styles.valueText}>
            {weight}.0 kg
          </Text>
        </View>
      </Surface>

      <Button
        mode="contained"
        onPress={handleContinue}
        loading={loading}
        disabled={loading}
        style={styles.continueButton}
        contentStyle={styles.continueButtonContent}
        labelStyle={styles.continueButtonLabel}
      >
        Continue
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    paddingHorizontal: 24,
    paddingTop: 56,
  },
  backButton: {
    position: "absolute",
    left: 24,
    top: 56,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#eee",
    alignItems: "center",
    justifyContent: "center",
  },
  backArrow: {
    fontSize: 20,
  },
  title: {
    fontWeight: "700",
    marginBottom: 24,
    marginTop: 12,
  },
  card: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    elevation: 0,
    backgroundColor: "#fff",
  },
  cardTitle: {
    marginBottom: 12,
    opacity: 0.8,
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    height: WINDOW_HEIGHT,
    gap: 16,
  },
  pickerWrapper: {
    flex: 1,
    position: "relative",
    height: WINDOW_HEIGHT,
    overflow: "hidden",
    borderRadius: 12,
    backgroundColor: "#fafafa",
  },
  centerHighlight: {
    position: "absolute",
    top: WINDOW_HEIGHT / 2 - ITEM_HEIGHT / 2,
    left: 6,
    right: 6,
    height: ITEM_HEIGHT,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#e0e0e0",
    backgroundColor: "transparent",
    zIndex: 1,
  },
  pickerContent: {
    paddingVertical: WINDOW_HEIGHT / 2 - ITEM_HEIGHT / 2,
  },
  pickerItem: {
    height: ITEM_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  pickerItemText: {
    fontSize: 18,
    color: "#999",
  },
  pickerItemSelected: {
    fontSize: 20,
    fontWeight: "700",
    color: "#000",
  },
  valueText: {
    minWidth: 88,
    textAlign: "right",
    fontWeight: "700",
  },
  continueButton: {
    marginTop: "auto",
    marginBottom: 40,
    borderRadius: 12,
    backgroundColor: "#e53935",
  },
  continueButtonContent: {
    paddingVertical: 6,
  },
  continueButtonLabel: {
    color: "#fff",
    fontWeight: "700",
  },
});

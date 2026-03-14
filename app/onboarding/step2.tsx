import { router } from "expo-router";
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

const YEARS = Array.from({ length: 71 }, (_, i) => 1950 + i);
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

function getAge(birthYear: number, birthMonth: number, birthDay: number) {
  const today = new Date();
  let age = today.getFullYear() - birthYear;
  const currentMonth = today.getMonth() + 1;
  const currentDay = today.getDate();
  if (
    birthMonth > currentMonth ||
    (birthMonth === currentMonth && birthDay > currentDay)
  ) {
    age--;
  }
  return age;
}

type Gender = "male" | "female";

type PickerProps = {
  data: number[];
  selectedValue: number;
  onValueChange: (value: number) => void;
  displayValue?: (value: number) => string;
};

function WheelPicker({
  data,
  selectedValue,
  onValueChange,
  displayValue,
}: PickerProps) {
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

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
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
                {displayValue ? displayValue(item) : String(item)}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

export default function OnboardingStep2() {
  const [gender, setGender] = useState<Gender>("male");
  const [year, setYear] = useState(2000);
  const [month, setMonth] = useState(1);
  const [day, setDay] = useState(1);

  const daysInMonth = getDaysInMonth(year, month);
  const dayOptions = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const age = getAge(year, month, day);

  useEffect(() => {
    if (day > daysInMonth) {
      setDay(daysInMonth);
    }
  }, [day, daysInMonth]);

  const handleContinue = () => {
    router.push({
      pathname: "/onboarding/step3" as never,
      params: {
        gender,
        year: String(year),
        month: String(month),
        day: String(day),
      },
    });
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
        So, tell us about yourself
      </Text>

      <Surface style={styles.card}>
        <Text variant="labelLarge" style={styles.cardTitle}>
          Gender
        </Text>
        <View style={styles.genderRow}>
          <TouchableOpacity
            style={[
              styles.genderOption,
              gender === "male" && styles.genderSelected,
            ]}
            onPress={() => setGender("male")}
            activeOpacity={0.8}
          >
            <Text style={styles.genderSymbol}>♂</Text>
            <Text variant="bodyLarge">Male</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.genderOption,
              gender === "female" && styles.genderSelected,
            ]}
            onPress={() => setGender("female")}
            activeOpacity={0.8}
          >
            <Text style={styles.genderSymbol}>♀</Text>
            <Text variant="bodyLarge">Female</Text>
          </TouchableOpacity>
        </View>
      </Surface>

      <Surface style={styles.card}>
        <View style={styles.birthdayHeader}>
          <Text variant="labelLarge" style={styles.cardTitle}>
            Birthday
          </Text>
          <Text variant="bodyMedium" style={styles.ageText}>
            {age} years old
          </Text>
        </View>
        <View style={styles.pickerRow}>
          <WheelPicker
            data={YEARS}
            selectedValue={year}
            onValueChange={setYear}
          />
          <WheelPicker
            data={MONTHS}
            selectedValue={month}
            onValueChange={setMonth}
            displayValue={(value) => MONTH_NAMES[value - 1]}
          />
          <WheelPicker
            data={dayOptions}
            selectedValue={day}
            onValueChange={setDay}
          />
        </View>
      </Surface>

      <Button
        mode="contained"
        onPress={handleContinue}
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
  birthdayHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  ageText: {
    opacity: 0.7,
  },
  genderRow: {
    flexDirection: "row",
    gap: 12,
  },
  genderOption: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: "#f0f0f0",
    alignItems: "center",
    justifyContent: "center",
  },
  genderSelected: {
    backgroundColor: "#e3f2fd",
    borderWidth: 2,
    borderColor: "#2196f3",
  },
  genderSymbol: {
    fontSize: 24,
    marginBottom: 4,
  },
  pickerRow: {
    flexDirection: "row",
    height: WINDOW_HEIGHT,
    gap: 8,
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

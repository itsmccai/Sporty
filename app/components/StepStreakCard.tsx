import { auth, db } from "@/lib/firebase";
import { localDateKey } from "@/lib/dateKey";
import * as ExpoHealthKit from "@kayzmann/expo-healthkit";
import { doc, updateDoc } from "firebase/firestore";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

const STEP_GOAL = 5000;
const MAX_DAYS = 4;

type DayStepItem = {
  date: Date;
  label: string;
  steps: number;
  isToday: boolean;
  completed: boolean;
  progress: number; // 0 ~ 1
};

function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

function formatDateLabel(date: Date) {
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function getLastNDays(count: number) {
  const today = new Date();
  return Array.from({ length: count }, (_, index) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (count - 1 - index));
    return d;
  });
}

function calculateStreak(days: DayStepItem[]) {
  let streak = 0;

  for (let i = days.length - 1; i >= 0; i--) {
    const item = days[i];

    if (i === days.length - 1 && !item.completed) {
      continue;
    }

    if (item.completed) {
      streak += 1;
    } else {
      break;
    }
  }

  return streak;
}

function RingProgress({ progress }: { progress: number }) {
  const degree = Math.max(0, Math.min(progress, 1)) * 360;

  return (
    <View style={styles.progressOuter}>
      <View
        style={[
          styles.progressFill,
          {
            transform: [{ rotate: `${degree}deg` }],
          },
        ]}
      />
      <View style={styles.progressInner}>
        <Text style={styles.progressText}>↻</Text>
      </View>
    </View>
  );
}

function DayNode({ item }: { item: DayStepItem }) {
  const showInProgress = item.isToday && !item.completed;

  return (
    <View style={styles.dayNode}>
      {item.completed ? (
        <View style={styles.doneCircle}>
          <Text style={styles.checkText}>✓</Text>
        </View>
      ) : showInProgress ? (
        <RingProgress progress={item.progress} />
      ) : (
        <View style={styles.pendingCircle} />
      )}

      <Text style={styles.stepsText}>{item.steps.toLocaleString()} steps</Text>
      <Text style={styles.dateText}>{item.label}</Text>
    </View>
  );
}

export default function StepStreakCard() {
  const [days, setDays] = useState<DayStepItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSteps = async () => {
    setLoading(true);
    setError(null);

    try {
      const available = ExpoHealthKit.isAvailable();

      if (!available) {
        setError("Apple Health is not available on this device.");
        setDays([]);
        return;
      }

      await ExpoHealthKit.requestAuthorization(["Steps"], []);

      const dates = getLastNDays(MAX_DAYS);

      const results = await Promise.all(
        dates.map(async (date) => {
          const isToday =
            startOfDay(date).getTime() === startOfDay(new Date()).getTime();

          const start = startOfDay(date);
          const end = isToday ? new Date() : endOfDay(date);

          const rawSteps = await ExpoHealthKit.getSteps(start, end);
          const steps = Math.round(rawSteps ?? 0);

          return {
            date,
            label: formatDateLabel(date),
            steps,
            isToday,
            completed: steps >= STEP_GOAL,
            progress: Math.min(steps / STEP_GOAL, 1),
          } satisfies DayStepItem;
        })
      );

      setDays(results);

      const u = auth.currentUser;
      if (u) {
        const todayItem = results.find((r) => r.isToday);
        if (todayItem) {
          updateDoc(doc(db, "users", u.uid), {
            stepsToday: todayItem.steps,
            stepsDayKey: localDateKey(),
          }).catch(() => {});
        }
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to read step count";
      const maybeRestricted =
        typeof msg === "string" && /error\s*2\b/i.test(msg);
      setError(
        maybeRestricted
          ? "Unable to read Apple Health step count (permission not granted or HealthKit not enabled). Please authorize in onboarding and ensure HealthKit is enabled for this build."
          : msg
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSteps();
  }, []);

  const streak = useMemo(() => calculateStreak(days), [days]);

  return (
    <View style={styles.card}>
      <Pressable style={styles.header} onPress={() => setExpanded((v) => !v)}>
        <View style={styles.headerLeft}>
          <Text style={styles.fire}>🔥</Text>
          <Text style={styles.title}>{streak} Day Streak</Text>
        </View>
        <Text style={styles.chevron}>{expanded ? "⌃" : "⌄"}</Text>
      </Pressable>

      {expanded ? (
        <>
          <View style={styles.divider} />

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator />
              <Text style={styles.helperText}>Loading step count...</Text>
            </View>
          ) : error ? (
            <View style={styles.centerBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : (
            <View style={styles.timelineSection}>
              <View style={styles.line} />
              <View style={styles.daysRow}>
                {days.map((item) => (
                  <DayNode key={item.label} item={item} />
                ))}
              </View>
            </View>
          )}
        </>
      ) : null}
    </View>
  );
}

const NODE_SIZE = 38;

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: "#FFF9F5",
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 18,
    borderWidth: 2,
    borderColor: "#F2B14A",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },

  fire: {
    fontSize: 28,
    marginRight: 8,
  },

  title: {
    fontSize: 20,
    fontWeight: "800",
    color: "#111",
  },

  chevron: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111",
  },

  divider: {
    height: 1,
    backgroundColor: "#F3DDDD",
    marginTop: 14,
    marginBottom: 16,
  },

  centerBox: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
  },

  helperText: {
    marginTop: 8,
    color: "#777",
  },

  errorText: {
    color: "#C62828",
    textAlign: "center",
  },

  timelineSection: {
    position: "relative",
    minHeight: 118,
  },

  line: {
    position: "absolute",
    top: NODE_SIZE / 2 - 3,
    left: 24,
    right: 24,
    height: 6,
    borderRadius: 999,
    backgroundColor: "#F8D9DC",
  },

  daysRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },

  dayNode: {
    width: 74,
    alignItems: "center",
  },

  doneCircle: {
    width: NODE_SIZE,
    height: NODE_SIZE,
    borderRadius: NODE_SIZE / 2,
    backgroundColor: "#F06060",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },

  pendingCircle: {
    width: NODE_SIZE,
    height: NODE_SIZE,
    borderRadius: NODE_SIZE / 2,
    backgroundColor: "#F6DCDD",
    borderWidth: 4,
    borderColor: "#F6DCDD",
    zIndex: 2,
  },

  checkText: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "900",
  },

  progressOuter: {
    width: NODE_SIZE,
    height: NODE_SIZE,
    borderRadius: NODE_SIZE / 2,
    backgroundColor: "#F6DCDD",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
    zIndex: 2,
  },

  progressFill: {
    position: "absolute",
    width: NODE_SIZE,
    height: NODE_SIZE,
    borderRadius: NODE_SIZE / 2,
    borderWidth: 5,
    borderColor: "#F06060",
    borderLeftColor: "transparent",
    borderBottomColor: "transparent",
  },

  progressInner: {
    width: NODE_SIZE - 10,
    height: NODE_SIZE - 10,
    borderRadius: (NODE_SIZE - 10) / 2,
    backgroundColor: "#FFF9F5",
    alignItems: "center",
    justifyContent: "center",
  },

  progressText: {
    fontSize: 13,
    color: "#F06060",
    fontWeight: "800",
  },

  stepsText: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: "800",
    color: "#111",
    textAlign: "center",
  },

  dateText: {
    marginTop: 2,
    fontSize: 12,
    color: "#8D8D8D",
    textAlign: "center",
  },
});
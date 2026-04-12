import * as HealthKit from "@kayzmann/expo-healthkit";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

// goal 和 天数
const GOAL = 5000;
const DAYS_COUNT = 4;

export default function StepStreakCard() {
  const [days, setDays] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [streak, setStreak] = useState(0);

  // 获取步数 
  const getStepsData = async () => {
    setLoading(true);
    try {
      // 检查能不能用
      const ok = HealthKit.isAvailable();
      if (!ok) return;

      // ask for 权限
      await HealthKit.requestAuthorization(["Steps"], []);

      const results = [];
      const now = new Date();

      // 一个一个拿
      for (let i = 0; i < DAYS_COUNT; i++) {
        const targetDate = new Date();
        targetDate.setDate(now.getDate() - (DAYS_COUNT - 1 - i));
        
        // 算一天的开始和结束
        const start = new Date(targetDate);
        start.setHours(0, 0, 0, 0);
        const end = (i === DAYS_COUNT - 1) ? new Date() : new Date(targetDate);
        if (i !== DAYS_COUNT - 1) end.setHours(23, 59, 59, 999);

        const count = await HealthKit.getSteps(start, end);
        const steps = Math.round(count || 0);

        results.push({
          label: `${targetDate.getMonth() + 1}/${targetDate.getDate()}`,
          steps: steps,
          done: steps >= GOAL,
          isToday: i === DAYS_COUNT - 1
        });
      }

      setDays(results);

      // 算连胜， 从今天往回数
      let currentStreak = 0;
      for (let i = results.length - 1; i >= 0; i--) {
        if (results[i].done) 
        {
          currentStreak++;
        } else if (results[i].isToday) {
          continue; // 今天还没达标不中断，明天再算
        } 
        else 
        {
          break; // 断了
        }
      }
      setStreak(currentStreak);
    } 
    catch (e) 
    {
      console.log("health data error", e);
    } 
    finally 
    {
      setLoading(false);
    }
  };

  useEffect(() => 
  {
    getStepsData();
  }, []);

  if (loading) return <ActivityIndicator style={{ margin: 20 }} />;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.fire}>🔥 {streak} Day Streak</Text>
        <Text style={styles.goalText}>Goal: {GOAL}</Text>
      </View>

      <View style={styles.row}>
        {days.map((day, idx) => (
          <View key={idx} style={styles.dayBox}>
            <View style={[styles.circle, day.done && styles.circleDone]}>
              {day.done ? (
                <Text style={styles.check}>✓</Text>
              ) : (
                <Text style={styles.smallSteps}>{day.steps}</Text>
              )}
            </View>
            <Text style={styles.dateLabel}>{day.isToday ? "Today" : day.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    margin: 16,
    padding: 20,
    backgroundColor: '#FFFBF0',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#FFE0B2',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20
  },
  fire: { fontSize: 20, fontWeight: 'bold', color: '#E65100' },
  goalText: { fontSize: 12, color: '#F57C00', fontWeight: '600' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  dayBox: { alignItems: 'center' },
  circle: {
    width: 45,
    height: 45,
    borderRadius: 25,
    backgroundColor: '#FFE0B2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8
  },
  circleDone: { backgroundColor: '#FB8C00' },
  check: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  smallSteps: { fontSize: 10, color: '#E65100', fontWeight: 'bold' },
  dateLabel: { fontSize: 12, color: '#999' }
});
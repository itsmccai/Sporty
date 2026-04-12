import { auth, db } from "@/lib/firebase";
import { router, useLocalSearchParams } from "expo-router";
import { doc, updateDoc } from "firebase/firestore";
import { useState } from "react";
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from "react-native";
import { Button, Text } from "react-native-paper";

export default function OnboardingStep4() {
  const params = useLocalSearchParams();

  // 默认值
  const [height, setHeight] = useState("170");
  const [weight, setWeight] = useState("65");
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    const user = auth.currentUser;
    if (!user) return router.replace("/landing");

    // 手动输入check
    const h = parseInt(height);
    const w = parseInt(weight);
    if (isNaN(h) || h < 50 || h > 250 || isNaN(w) || w < 20) {
      Alert.alert("数值好像不对", "请检查一下身高体重是否填错了");
      return;
    }

    setLoading(true);
    try {
      // 生日逻辑
      const birthday = new Date(
        Number(params.year),
        Number(params.month) - 1,
        Number(params.day)
      ).toISOString();

      await updateDoc(doc(db, "users", user.uid), {
        gender: params.gender || "other",
        birthday,
        height: h,
        weight: w,
      });

      router.push("./step5");
    } catch (e) {
      Alert.alert("抱歉", "保存失败了，请重试");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.screen}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.inner}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text style={{fontSize: 20}}>←</Text>
          </TouchableOpacity>

          <View style={styles.header}>
            <Text style={styles.title}>你的身高体重</Text>
            <Text style={styles.subtitle}>让我们更了解你一些</Text>
          </View>

          <View style={styles.inputSection}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>身高 (cm)</Text>
              <TextInput
                style={styles.input}
                value={height}
                onChangeText={setHeight}
                keyboardType="numeric"
                maxLength={3}
                placeholder="170"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>体重 (kg)</Text>
              <TextInput
                style={styles.input}
                value={weight}
                onChangeText={setWeight}
                keyboardType="numeric"
                maxLength={3}
                placeholder="65"
              />
            </View>
          </View>

          <Button
            mode="contained"
            onPress={handleContinue}
            loading={loading}
            disabled={loading}
            style={styles.btn}
            contentStyle={{ height: 50 }}
          >
            下一步
          </Button>
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#fff",
  },
  inner: {
    flex: 1,
    padding: 24,
    paddingTop: 60,
  },
  backBtn: {
    marginBottom: 30,
    width: 40,
  },
  header: {
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#1F2937",
  },
  subtitle: {
    fontSize: 15,
    color: "#6B7280",
    marginTop: 8,
  },
  inputSection: {
    gap: 25,
    marginBottom: 40,
  },
  inputGroup: {
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    paddingBottom: 8,
  },
  label: {
    fontSize: 12,
    color: "#9D2235",
    fontWeight: "600",
    marginBottom: 4,
  },
  input: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1F2937",
    padding: 0,
  },
  btn: {
    backgroundColor: "#9D2235",
    borderRadius: 12,
    marginTop: "auto",
    marginBottom: 20,
  },
});
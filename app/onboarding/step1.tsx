import * as ExpoHealthKit from "@kayzmann/expo-healthkit";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState } from "react";
import { Image, StyleSheet, TouchableOpacity, View } from "react-native";
import { Button, Text } from "react-native-paper";

/**
 * 引导步骤 1：请求 Apple 健康（HealthKit）权限。
 * 需在真机 iOS 设备上使用开发构建（expo-dev-client）。
 */
export default function OnboardingStep1() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 你可以把这里替换成自己的图片，例如：
  // const heroImage = require("../../assets/images/onboarding-step1.png");
  const heroImage: number | null = null;

  const handleRequestHealth = async () => {
    setLoading(true);
    setError(null);

    try {
      const available = ExpoHealthKit.isAvailable();
      if (!available) {
        // 模拟器或 HealthKit 不可用时仍允许继续
        goToNext();
        return;
      }
      // 请求健康权限 读和写
      await ExpoHealthKit.requestAuthorization(
        [
          "Workout",
          "Steps",
          "HeartRate",
          "ActiveEnergy",
          "Distance",
        ],
        ["Workout", "Steps", "ActiveEnergy", "Distance"]
      );
      goToNext();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not request health permission"
      );
    } finally {
      setLoading(false);
    }
  };

  const goToNext = () => {
    router.push("/onboarding/step2");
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

      <LinearGradient
        colors={["#ff4d4f", "#ffffff"]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.topHalf}
      >
        {heroImage ? (
          <Image source={heroImage} resizeMode="contain" style={styles.hero} />
        ) : (
          <View style={styles.heroPlaceholder}>
            <Text variant="bodyMedium" style={styles.heroPlaceholderText}>
              在这里插入图片
            </Text>
          </View>
        )}
      </LinearGradient>

      <View style={styles.bottomHalf}>
        <Text variant="headlineSmall" style={styles.title}>
          Connect to Apple Health
        </Text>
        <Text variant="bodyLarge" style={styles.subtitle}>
          To track and record your workout, Sporty needs to connect to your
          Apple Health.
        </Text>

        <View style={styles.shieldRow}>
          <Text style={styles.shieldIcon}>🛡️</Text>
        </View>

        <Text variant="bodySmall" style={styles.note}>
          Your Apple Health data will be securely stored on this device until
          you choose to sync data to the cloud.
        </Text>

        {error ? (
          <Text variant="bodySmall" style={styles.error}>
            {error}
          </Text>
        ) : null}

        <Button
          mode="contained"
          onPress={handleRequestHealth}
          loading={loading}
          disabled={loading}
          style={styles.continueButton}
          contentStyle={styles.continueButtonContent}
          labelStyle={styles.continueButtonLabel}
        >
          {loading ? "Requesting…" : "Continue"}
        </Button>

        <Button
          mode="text"
          onPress={goToNext}
          disabled={loading}
          style={styles.skipButton}
          labelStyle={styles.skipLabel}
        >
          Skip for now
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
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
  topHalf: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 72,
    paddingBottom: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  hero: {
    width: "100%",
    height: "100%",
    maxHeight: 320,
  },
  heroPlaceholder: {
    width: "100%",
    maxWidth: 520,
    height: 200,
    borderRadius: 24,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "rgba(255,255,255,0.7)",
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroPlaceholderText: {
    color: "rgba(0,0,0,0.65)",
  },
  bottomHalf: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 28,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "flex-start",
  },
  title: {
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 10,
  },
  subtitle: {
    textAlign: "center",
    opacity: 0.85,
    lineHeight: 22,
    marginBottom: 18,
  },
  shieldRow: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  shieldIcon: {
    fontSize: 18,
    opacity: 0.8,
  },
  note: {
    textAlign: "center",
    opacity: 0.55,
    lineHeight: 18,
    marginBottom: 18,
  },
  error: {
    color: "#b00020",
    textAlign: "center",
    marginBottom: 12,
  },
  continueButton: {
    marginTop: 10,
    marginBottom: 8,
    borderRadius: 18,
    backgroundColor: "#ef5350",
    alignSelf: "stretch",
  },
  continueButtonContent: {
    paddingVertical: 10,
  },
  continueButtonLabel: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
  skipButton: {
    marginBottom: 4,
  },
  skipLabel: {
    opacity: 0.7,
  },
});

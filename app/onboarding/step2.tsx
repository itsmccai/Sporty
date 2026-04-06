import * as ExpoHealthKit from "@kayzmann/expo-healthkit";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Linking, StyleSheet, TouchableOpacity, View } from "react-native";
import { Button, Text } from "react-native-paper";
/**
 * 
 * step2: connect to apple healths
 * 
 */
export default function OnboardingStep2() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [available, setAvailable] = useState(true);
  
  //ref:https://www.npmjs.com/package/@kayzmann/expo-healthkit


  const heroImage = require("@/assets/images/react-logo.png");
  useEffect(() => 
    {
    setAvailable(ExpoHealthKit.isAvailable());
  }, []);

  const openSettings = () => {
    Linking.openSettings().catch(() => {});
  };

  const goNext = () => {
    router.push("/onboarding/step3");
  };

  const handleRequestHealth = async () => 
    {
    setLoading(true);
    setError("");

    try {
      const ok = ExpoHealthKit.isAvailable();

      if (!ok) 
      {
        setError("Apple Health is not available on this device or build.");
        return;
      }

      await ExpoHealthKit.requestAuthorization(
        ["Workout", "Steps", "HeartRate", "ActiveEnergy", "Distance"],
        ["Workout", "Steps", "ActiveEnergy", "Distance"]
      );

      goNext();
    } 
    catch (e) 
    {
      if (e instanceof Error) 
      {
        setError(e.message);
      } 
      else 
      {
        setError("Could not request permission.");
      }
    } 
    finally 
    {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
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
          <View style={styles.placeholder}>
            <Text>Insert an image here.</Text>
          </View>
        )}
      </LinearGradient>

      <View style={styles.bottomHalf}>
        <Text variant="headlineSmall" style={styles.title}>
          Connect to Apple Health
        </Text>

        <Text variant="bodyLarge" style={styles.subtitle}>
          Sporty needs Apple Health to track your workouts.
        </Text>

        <Text style={styles.note}>
          Your health data stays on your device unless you sync it later.
        </Text>

        {!available && (
          <Text style={styles.hint}>
            This build may not support Apple Health.
          </Text>
        )}

        {error !== "" && <Text style={styles.error}>{error}</Text>}

        <Button
          mode="contained"
          onPress={handleRequestHealth}
          loading={loading}
          disabled={loading}
          style={styles.continueButton}
        >
          {loading ? "Requesting..." : "Continue"}
        </Button>

        <Button mode="text" onPress={openSettings}>
          Open system settings
        </Button>

        <Button mode="text" onPress={goNext} disabled={loading}>
          Skip for now
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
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
  placeholder: {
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
  bottomHalf: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 28,
    alignItems: "center",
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
  note: {
    textAlign: "center",
    opacity: 0.6,
    marginBottom: 18,
  },
  hint: {
    textAlign: "center",
    marginBottom: 10,
    color: "#7a4d2b",
  },
  error: {
    textAlign: "center",
    marginBottom: 12,
    color: "#b00020",
  },
  continueButton: {
    alignSelf: "stretch",
    borderRadius: 18,
    backgroundColor: "#ef5350",
    marginBottom: 8,
  },
});
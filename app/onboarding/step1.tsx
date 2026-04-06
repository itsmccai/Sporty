  import { auth, db } from "@/lib/firebase";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { doc, updateDoc } from "firebase/firestore";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Button, Surface, Text, TextInput } from "react-native-paper";

//定义颜色
  const TEMPLE_RED = "#9D2235";
  const TEXT_DARK = "#1F2937";
  const TEXT_MUTED = "#6B7280";
  const NICKNAME_MAX = 24;  

  /**
   * step1: 写名字，写入 Firestore users/{uid}.nickname。
   */
  export default function OnboardingStep1() 
  {
    const [nickname, setNickname] = useState("");
    const [loading, setLoading] = useState(false);

    const handleContinue = async () => 
      {
      const trimmed = nickname.trim();
      //empty value check
      if (!trimmed) 
      {
        alert("Please enter a nickname.");
        return;
      }

      const user = auth.currentUser;
      if (!user) {    
        router.replace("/landing");
        return;
      }

      setLoading(true);
      try 
      {
        await updateDoc(doc(db, "users", user.uid), 
        {
          nickname: trimmed,
        });
        router.push("/onboarding/step2");
      } 
      catch 
      {
        alert("Failed to save. Please try again.");
      } 
      finally 
      {
        setLoading(false);
      }
    };

    return (
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <LinearGradient
          colors={["rgba(157,34,53,0.18)", "rgba(157,34,53,0.06)", "transparent"]}
          locations={[0, 0.45, 1]}
          style={styles.topGlow}
          pointerEvents="none"
        />

        <View style={styles.bgCircleTop} pointerEvents="none" />
        <View style={styles.bgCircleBottom} pointerEvents="none" />

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          activeOpacity={0.85}
        >
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.eyebrow}>PROFILE</Text>
          <Text variant="headlineMedium" style={styles.title}>
            Your nickname
          </Text>
        
        </View>

        <Surface style={styles.card} elevation={1}>
          <Text variant="labelLarge" style={styles.cardLabel}>
            Nickname
          </Text>
          <TextInput
            mode="outlined"
            value={nickname}
            onChangeText={(text: string) =>
              setNickname(
                text.length > NICKNAME_MAX ? text.slice(0, NICKNAME_MAX) : text
              )
            }
            placeholder="UserName"
            maxLength={NICKNAME_MAX}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
            outlineColor="rgba(157,34,53,0.35)"
            activeOutlineColor={TEMPLE_RED}
          />
          <Text style={styles.hint}>
            Max {NICKNAME_MAX} characters
          </Text>
        </Surface>

        <View style={styles.footer}>
          <Button
            mode="contained"
            onPress={handleContinue}
            loading={loading}
            disabled={loading}
            style={styles.continueButton}
            contentStyle={styles.continueButtonContent}
            buttonColor={TEMPLE_RED}
          >
            Continue
          </Button>
        </View>
      </KeyboardAvoidingView>
    );
  }

  const styles = StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: "#ffffff",
      paddingHorizontal: 24,
      paddingTop: 56,
    },
    topGlow: {
      ...StyleSheet.absoluteFillObject,
      height: 280,
    },
    bgCircleTop: {
      position: "absolute",
      width: 220,
      height: 220,
      borderRadius: 110,
      backgroundColor: "rgba(157,34,53,0.06)",
      top: -40,
      right: -60,
    },
    bgCircleBottom: {
      position: "absolute",
      width: 160,
      height: 160,
      borderRadius: 80,
      backgroundColor: "rgba(157,34,53,0.04)",
      bottom: 120,
      left: -50,
    },
    backButton: {
      position: "absolute",
      left: 24,
      top: 56,
      zIndex: 10,
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: "#F3F4F6",
      alignItems: "center",
      justifyContent: "center",
    },
    backArrow: {
      fontSize: 20,
      color: TEXT_DARK,
    },
    header: {
      marginTop: 48,
      marginBottom: 24,
    },
    eyebrow: {
      fontSize: 11,
      letterSpacing: 2,
      color: TEMPLE_RED,
      fontWeight: "700",
      marginBottom: 8,
    },
    title: {
      color: TEXT_DARK,
      fontWeight: "700",
      marginBottom: 8,
    },
    subtitle: {
      color: TEXT_MUTED,
      fontSize: 15,
      lineHeight: 22,
    },
    card: {
      borderRadius: 16,
      padding: 20,
      backgroundColor: "#ffffff",
    },
    cardLabel: {
      color: TEXT_DARK,
      marginBottom: 12,
    },
    input: {
      backgroundColor: "#ffffff",
    },
    hint: {
      marginTop: 8,
      fontSize: 12,
      color: TEXT_MUTED,
    },
    footer: {
      marginTop: "auto",
      paddingBottom: 36,
      paddingTop: 24,
    },
    continueButton: {
      borderRadius: 12,
    },
    continueButtonContent: {
      paddingVertical: 8,
    },
  });

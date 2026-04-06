  import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Platform, Pressable, StyleSheet, TouchableOpacity, View } from "react-native";
import { Button, Surface, Text } from "react-native-paper";

  const TEMPLE_RED = "#9D2235";
  const MALE_COLOR = "#3B82F6";
  const FEMALE_COLOR = "#FF5FA2";
  const TEXT_DARK = "#1F2937";
  const TEXT_MUTED = "#6B7280";

  const MIN_BIRTH = new Date(1950, 0, 1);

  function getAge(birth: Date) {
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) 
    {
      age--;
    }
    return age;
  }

  //gender picker
  type Gender = "male" | "female";

  export default function OnboardingStep3() {
    const [gender, setGender] = useState<Gender>("male");
    const [birthDate, setBirthDate] = useState(() => new Date(2000, 0, 1));
    const maxBirth = useMemo(() => new Date(), []);

    const age = getAge(birthDate);

    const openAndroidDatePicker = () => {
      DateTimePickerAndroid.open({
        value: birthDate,
        mode: "date",
        maximumDate: maxBirth,
        minimumDate: MIN_BIRTH,
        onChange: (_, selected) => {
          if (selected) setBirthDate(selected);
        },
      });
    };

    const handleContinue = () => {
      router.push({
        pathname: "/onboarding/step4",
        params: {
          gender,
          year: String(birthDate.getFullYear()),
          month: String(birthDate.getMonth() + 1),
          day: String(birthDate.getDate()),
        },
      });
    };

    const dateLabel = birthDate.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

    return (
      <View style={styles.container}>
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
          <Text style={styles.eyebrow}>WELCOME</Text>
          <Text variant="headlineMedium" style={styles.title}>
            So, tell us about yourself
          </Text>
          <Text style={styles.subtitle}>
            A few quick details to personalize your experience.
          </Text>
        </View>

        <Surface style={styles.card} elevation={1}>
          <Text variant="labelLarge" style={styles.cardTitle}>
            Gender
          </Text>

          <View style={styles.genderRow}>
            <TouchableOpacity
              style={[
                styles.genderOption,
                gender === "male" && styles.genderMaleSelected,
              ]}
              onPress={() => setGender("male")}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.genderSymbol,
                  gender === "male" && { color: MALE_COLOR },
                ]}
              >
                ♂
              </Text>
              <Text
                style={[
                  styles.genderText,
                  gender === "male" && styles.genderMaleTextSelected,
                ]}
              >
                Male
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.genderOption,
                gender === "female" && styles.genderFemaleSelected,
              ]}
              onPress={() => setGender("female")}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.genderSymbol,
                  gender === "female" && { color: FEMALE_COLOR },
                ]}
              >
                ♀
              </Text>
              <Text
                style={[
                  styles.genderText,
                  gender === "female" && styles.genderFemaleTextSelected,
                ]}
              >
                Female
              </Text>
            </TouchableOpacity>
          </View>
        </Surface>

        <Surface style={styles.card} elevation={1}>
          <View style={styles.birthdayHeader}>
            <Text variant="labelLarge" style={styles.cardTitle}>
              Birthday
            </Text>
            <View style={styles.ageBadge}>
              <Text style={styles.ageBadgeText}>{age} years old</Text>
            </View>
          </View>

          {Platform.OS === "ios" ? (
            <DateTimePicker
              value={birthDate}
              mode="date"
              display="spinner"
              themeVariant="light"
              maximumDate={maxBirth}
              minimumDate={MIN_BIRTH}
              onChange={(_, selected) => {
                if (selected) setBirthDate(selected);
              }}
            />
          ) : (
            <Pressable
              onPress={openAndroidDatePicker}
              style={({ pressed }) => [
                styles.androidDateField,
                pressed && styles.androidDateFieldPressed,
              ]}
            >
              <Text style={styles.androidDateLabel}>{dateLabel}</Text>
              <Text style={styles.androidDateHint}>Tap to change</Text>
            </Pressable>
          )}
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
      backgroundColor: "#FAFAFB",
      paddingHorizontal: 24,
      paddingTop: 56,
    },

    topGlow: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 220,
    },

    bgCircleTop: {
      position: "absolute",
      width: 220,
      height: 220,
      borderRadius: 110,
      backgroundColor: "rgba(157,34,53,0.05)",
      top: -70,
      right: -40,
    },

    bgCircleBottom: {
      position: "absolute",
      width: 180,
      height: 180,
      borderRadius: 90,
      backgroundColor: "rgba(157,34,53,0.03)",
      bottom: 90,
      left: -40,
    },

    backButton: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: "#FFFFFF",
      borderWidth: 1,
      borderColor: "rgba(0,0,0,0.05)",
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 18,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.05,
      shadowRadius: 12,
    },

    backArrow: {
      fontSize: 20,
      color: TEXT_DARK,
      fontWeight: "700",
    },

    header: {
      marginBottom: 24,
    },

    eyebrow: {
      color: TEMPLE_RED,
      fontSize: 12,
      fontWeight: "800",
      letterSpacing: 1.5,
      marginBottom: 8,
    },

    title: {
      color: TEXT_DARK,
      fontWeight: "800",
      marginBottom: 8,
      lineHeight: 34,
    },

    subtitle: {
      color: TEXT_MUTED,
      fontSize: 15,
      lineHeight: 22,
      maxWidth: "92%",
    },

    card: {
      padding: 20,
      borderRadius: 24,
      marginBottom: 18,
      backgroundColor: "#FFFFFF",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.06,
      shadowRadius: 20,
    },

    cardTitle: {
      marginBottom: 0,
      color: TEXT_DARK,
      fontWeight: "700",
      opacity: 0.95,
      letterSpacing: 0.2,
    },

    birthdayHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },

    ageBadge: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: "#FCECEF",
      borderWidth: 1,
      borderColor: "rgba(157,34,53,0.10)",
    },

    ageBadgeText: {
      color: TEMPLE_RED,
      fontSize: 13,
      fontWeight: "700",
    },

    androidDateField: {
      paddingVertical: 16,
      paddingHorizontal: 16,
      borderRadius: 18,
      backgroundColor: "#F8F9FB",
      borderWidth: 1,
      borderColor: "rgba(157,34,53,0.08)",
    },

    androidDateFieldPressed: {
      opacity: 0.92,
    },

    androidDateLabel: {
      fontSize: 18,
      fontWeight: "700",
      color: TEXT_DARK,
    },

    androidDateHint: {
      marginTop: 4,
      fontSize: 13,
      color: TEXT_MUTED,
    },

    genderRow: {
      flexDirection: "row",
      gap: 12,
      marginTop: 12,
    },

    genderOption: {
      flex: 1,
      paddingVertical: 18,
      borderRadius: 18,
      backgroundColor: "#F8F9FB",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1.5,
      borderColor: "transparent",
    },

    genderMaleSelected: {
      backgroundColor: "#EEF5FF",
      borderColor: MALE_COLOR,
      shadowColor: MALE_COLOR,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.12,
      shadowRadius: 14,
    },

    genderFemaleSelected: {
      backgroundColor: "#FFF0F6",
      borderColor: FEMALE_COLOR,
      shadowColor: FEMALE_COLOR,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.12,
      shadowRadius: 14,
    },

    genderSymbol: {
      fontSize: 24,
      marginBottom: 6,
      color: TEXT_DARK,
    },

    genderText: {
      fontSize: 16,
      color: TEXT_DARK,
      fontWeight: "600",
    },

    genderMaleTextSelected: {
      color: MALE_COLOR,
      fontWeight: "800",
    },

    genderFemaleTextSelected: {
      color: FEMALE_COLOR,
      fontWeight: "800",
    },

    continueButton: {
      marginTop: "auto",
      marginBottom: 40,
      borderRadius: 18,
      overflow: "hidden",
      backgroundColor: TEMPLE_RED,
      shadowColor: TEMPLE_RED,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.18,
      shadowRadius: 18,
    },

    continueButtonContent: {
      paddingVertical: 10,
    },

    continueButtonLabel: {
      color: "#FFFFFF",
      fontWeight: "800",
      fontSize: 16,
      letterSpacing: 0.3,
    },
  });

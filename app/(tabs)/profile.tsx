import StepStreakCard from "@/app/components/StepStreakCard";
import { ScrollView, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

export default function ProfileTab() {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <StepStreakCard />

      <View style={styles.content}>
        <Text variant="headlineMedium">Profile</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 32,
    backgroundColor: "#FFF7F4",
  },
  content: {
    paddingHorizontal: 16,
    marginTop: 20,
  },
});
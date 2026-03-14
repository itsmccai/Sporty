import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

export default function MatchTab() {
  return (
    <View style={styles.container}>
      <Text variant="headlineMedium">Match</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

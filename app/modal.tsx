import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

/**
 * Modal screen opened from the tab bar (e.g. header icon). Placeholder content.
 */
export default function ModalScreen() {
  return (
    <View style={styles.container}>
      <Text variant="bodyLarge">Modal content</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
});

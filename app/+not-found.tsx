import { Link } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";

/**
 * 404: shown when no route matches; includes link back to home.
 */
export default function NotFoundScreen() {
  return (
    <View style={styles.container}>
        <Text variant="headlineSmall">Page not found</Text>
        <Link href="/landing" style={styles.link}>
          <Text>Back to home</Text>
        </Link>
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
  link: {
    marginTop: 16,
  },
});

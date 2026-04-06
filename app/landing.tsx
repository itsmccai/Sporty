  import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Text } from "react-native-paper";

  /**
   * Landing page:真正的主页 entry
   * view：做页面布局 ， layout：flexbox布局
   */
  export default function LandingScreen() {
    return (
      <View style={styles.container}>
        <Text variant="headlineMedium" style={styles.title}>
          Sporty
        </Text>
        <Text variant="bodyLarge" style={styles.subtitle}>
          Welcome, sign in or create an account
        </Text>
        <Button
          mode="elevated"
          onPress={() => router.push("/login")}  //把login page push到nav上
          style={styles.button}
        >
          Login
        </Button>
        <Button
          mode="outlined"
          onPress={() => router.push("/register")}
          style={styles.button}
        >
          Register
        </Button>
      </View>
    );
  }

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: 24,
    },
    title: {
      marginBottom: 8,
    },
    subtitle: {
      marginBottom: 32,
      opacity: 0.8,
    },
    button: {
      marginTop: 12,
      minWidth: 200,
    },
  });

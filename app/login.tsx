import { router } from "expo-router";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Surface, Text, TextInput } from "react-native-paper";
import { auth, db } from "@/lib/firebase";

/**
 * Login screen: authenticates with Firebase Auth using email/password, then navigates to (tabs).
 */
export default function LoginScreen() {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      alert("Please enter email and password");
      return;
    }
    setLoading(true);
    try {
      const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
      const userSnap = await getDoc(doc(db, "users", user.uid));
      const completed = userSnap.data()?.onboardingCompleted === true;
      router.replace(completed ? "/(tabs)" as never : "/onboarding/step1" as never);
    } catch (err: unknown) {
      const message = err && typeof err === "object" && "message" in err ? String((err as { message: string }).message) : "Login failed";
      alert(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.wrapper}>
      <Surface style={styles.surface}>
        <Text style={styles.title}>Login</Text>
        <TextInput
          keyboardType="email-address"
          onChangeText={(text: string) => setEmail(text)}
          placeholder="Email"
          style={styles.input}
          value={email}
        />
        <TextInput
          onChangeText={(text: string) => setPassword(text)}
          placeholder="Password"
          secureTextEntry
          style={styles.input}
          value={password}
        />
        <Button
          style={styles.button}
          mode="elevated"
          onPress={handleLogin}
          loading={loading}
          disabled={loading}
        >
          Login
        </Button>
      </Surface>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  surface: {
    padding: 20,
    width: 320,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    margin: 40,
    fontSize: 20,
  },
  input: {
    margin: 5,
    width: 300,
  },
  button: {
    marginTop: 10,
  },
});

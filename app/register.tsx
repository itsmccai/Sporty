import { router } from "expo-router";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Surface, Text, TextInput } from "react-native-paper";
import { auth, db } from "@/lib/firebase";

/**
 * Register screen: creates account in Firebase Auth and saves user profile to Firestore users collection.
 * The same email/password can then be used to log in.
 */
export default function RegisterScreen() {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!email.trim() || !password) {
      alert("Please enter email and password");
      return;
    }
    setLoading(true);
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
      // Save user profile to Firestore users/{uid} for later use
      await setDoc(doc(db, "users", user.uid), {
        email: user.email ?? email.trim(),
        createdAt: serverTimestamp(),
      });
      router.replace("/onboarding/step1" as never);
    } catch (err: unknown) {
      const message = err && typeof err === "object" && "message" in err ? String((err as { message: string }).message) : "Registration failed";
      alert(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.wrapper}>
      <Surface style={styles.surface}>
        <Text style={styles.title}>Register</Text>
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
          onPress={handleRegister}
          loading={loading}
          disabled={loading}
        >
          Register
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

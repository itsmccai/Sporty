import { auth, db } from "@/lib/firebase";
import { router } from "expo-router";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Surface, Text, TextInput } from "react-native-paper";

//refs：https://firebase.google.com/docs/auth/web/password-auth?

export default function RegisterScreen() 
{
  const [email, setEmail] = useState<string>(""); //current setcurrent
  const [password, setPassword] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => 
    {
    if (!email.trim() || !password) {
      alert("Please enter email and password");
      return;
    }
    setLoading(true);
    try 
    {
      const result = await createUserWithEmailAndPassword(auth, email.trim(), password); //result返回很多信息 包含user
      const user = result.user;
      //email 因为用户可能没有email 或者 email是空
      let userEmail = "";
      //处理返回的user对象里有没有email
      if (user.email) 
        {
        userEmail = user.email;
      } 
      else 
      {
        //如果user.email不存在 就用email.trim
        userEmail = email.trim();
      }
    
      // 写入到 Firestore
      await setDoc(doc(db, "users", user.uid), 
      {
        email: userEmail,
        createdAt: serverTimestamp(),
      });
    
      // 跳转【onboarding】页面
      router.replace("/onboarding/step1");
    } 
    catch (e) 
    {
      if (e instanceof Error) 
      {
        alert(e.message);
      } 
      else 
      {
        alert("Registration failed");
      }
    } 
    finally 
    {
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

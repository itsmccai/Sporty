import { auth, db } from "@/lib/firebase"; //初始化firebase
import { router } from "expo-router";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Surface, Text, TextInput } from "react-native-paper";
//surface with elevation

//ref：https://firebase.google.com/docs/auth/web/password-auth?utm_source=chatgpt.com&hl=zh-cn
//https://oss.callstack.com/react-native-paper/docs/components/TextInput/?utm_source=chatgpt.com reactpaper

export default function LoginScreen() 
{
  //定义登录页面components
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => 
    {
    //空值判断 trim：去除字符串两端的空格
    //如果为空 直接return跳过联网 
    //联网需要async 和 await
    if (!email.trim() || !password) 
      {
      alert("Please enter your email and password");
      return;
    }
    setLoading(true);
    try {
      //await:发送给firebase握手成功后返回user
      const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
      //获取用户信息
      const userSnap = await getDoc(doc(db, "users", user.uid));
      //获取用户信息中的onboardingCompleted
      const completed = userSnap.data()?.onboardingCompleted === true;
      //true为老用户直接跳【tab】 false为新用户 跳转【onboarding】页面
      if (completed) 
        {
        router.replace("/(tabs)");
      } else 
      {
        router.replace("/onboarding/step1");
      }
    } catch (e) 
    {
      alert(e instanceof Error ? e.message : "Login failed");
    } finally 
    {
      setLoading(false);
    }
  };
// view -》 surface card里包含输入以及确认按钮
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
  wrapper: 
  {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  surface: 
  {
    padding: 20,
    width: 320,
    alignItems: "center",
    justifyContent: "center",
  },
  title: 
  {
    margin: 40,
    fontSize: 20,
  },
  input: 
  {
    margin: 5,
    width: 300,
  },
  button: 
  {
    marginTop: 10,
  },
});

import StepStreakCard from "@/app/components/StepStreakCard";
import { auth } from "@/lib/firebase";
import { useRouter } from "expo-router";
import { signOut } from "firebase/auth";
import React from "react";
import { StyleSheet, View } from "react-native";
import { Button, Text } from "react-native-paper";

export default function ProfileTab() {
  const router = useRouter();

  const handleLogout = () => 
  {
    //promise
    signOut(auth).finally(() => router.replace("/landing"));
  };

  return (
    <View style={styles.screen}>
      <View style={styles.main}>
        <Text style={styles.title}>My Profile</Text>
        
        <StepStreakCard />
        
      </View>

      {/* exit button */}
      <View style={styles.footer}>
        <Button 
          mode="contained" 
          onPress={handleLogout} 
          style={styles.btn}
          buttonColor="#9D2235"
        >
          Log out
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#FFF7F4", padding: 20 },
  main: { flex: 1, paddingTop: 40 },
  title: { fontSize: 28, fontWeight: "bold", marginBottom: 20 },
  footer: { paddingBottom: 30 },
  btn: { borderRadius: 10 }
});
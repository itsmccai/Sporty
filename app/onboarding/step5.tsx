import { auth, db, storage } from "@/lib/firebase";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { doc, updateDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { useState } from "react";
import { Alert, StyleSheet, TouchableOpacity, View } from "react-native";
import { Button, Text } from "react-native-paper";

export default function OnboardingStep5() 
{
  const [photo, setPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // 权限 Hook 
  // 返回当前状态和一个请求权限的方法
  const [permissionResponse, requestPermission] = ImagePicker.useMediaLibraryPermissions();

  // 1. 检查权限
  const pickImage = async () => 
    {
    if (!permissionResponse?.granted) {
      const permission = await requestPermission();
      if (!permission.granted) {
        Alert.alert("权限请求", "我们需要相册权限来设置你的头像");
        return;
      }
    }

    // 2. 选照片
    const result = await ImagePicker.launchImageLibraryAsync(
    {
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled) 
    {
      setPhoto(result.assets[0].uri);
    }
  };

  const handleUpload = async () => 
    {
    // 如果没照片 直接返回
    if (!photo) return;
    // 如果没用户 直接返回
    const user = auth.currentUser;
    if (!user) return;

    setLoading(true);
    try {
      // 获取照片的blob
      const response = await fetch(photo);
      const blob = await response.blob(); //convert the image to a blob for firebase storage
      // 上传照片到firebase storage
      const fileRef = ref(storage, `users/${user.uid}/avatar.jpg`);
      await uploadBytes(fileRef, blob);
      // 获取照片的url 在app里显示
      const url = await getDownloadURL(fileRef);
      // 更新用户信息 照片url 和 完成 onboarding

      await updateDoc(doc(db, "users", user.uid), {
        photoUrls: [url],
        photoUrl: url,
        onboardingCompleted: true,
      });

      router.replace("/(tabs)");
    } catch (e) 
    {
      Alert.alert("Failed", "Try again.");
    } finally 
    {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Upload</Text>
        <Text style={styles.subtitle}>Pick your best photo.</Text>
      </View>
    {/* 整个页面触碰的话都会出触发pickImage */} 
      <TouchableOpacity 
        style={styles.avatarContainer} 
        onPress={pickImage}
        disabled={loading}
      >
        {/* 有照片显示照片 没有照片显示占位 灰色背景 */}
        {photo ? (
          <Image source={{ uri: photo }} style={styles.avatar} />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.plus}>+</Text>
          </View>
        )}
      </TouchableOpacity>

      <View style={styles.footer}>
        <Button
          mode="contained"
          onPress={handleUpload}
          loading={loading}
          disabled={!photo || loading}
          style={styles.mainBtn}
        >
          Done
        </Button>
        
        <Button 
          mode="text" 
          onPress={() => router.back()} 
          disabled={loading}
          textColor="#6B7280"
        >
          Back
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    paddingHorizontal: 30,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 50,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
  },
  avatarContainer: {
    width: 160,
    height: 160,
    alignSelf: 'center',
    marginBottom: 60,
  },
  avatar: {
    width: 160,
    height: 160,
    borderRadius: 80,
  },
  placeholder: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
  },
  plus: {
    fontSize: 40,
    color: '#9D2235',
  },
  footer: {
    gap: 10,
  },
  mainBtn: {
    backgroundColor: '#9D2235',
    paddingVertical: 4,
    borderRadius: 12,
  }
});
import { auth, db, storage, storageBucket } from "@/lib/firebase";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { doc, updateDoc } from "firebase/firestore";
import { getDownloadURL, ref } from "firebase/storage";
import { useState } from "react";
import {
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Button, Text } from "react-native-paper";

const { width } = Dimensions.get("window");
/** 九宫格单元之间的间距 */
const GAP = 8;
/** 与 ScrollView 左右 padding 24×2 对齐后的内容区宽度 */
const GRID_WIDTH = width - 48;
/** 3 列布局：总宽减去两道缝，再均分，保证每格等大 */
const CELL_SIZE = Math.floor((GRID_WIDTH - GAP * 2) / 3);

const MAX_PHOTOS = 9;
const MIN_PHOTOS = 1;

const RED = "#9D2235";
const DARK = "#1F2937";
const GRAY = "#6B7280";

/** 本地预览用 uri；上传优先走 base64 转字节（避免 RN 上 Blob/file URI 不稳定） */
type PhotoItem = {
  uri: string;
  base64?: string;
};

/** 将 ImagePicker 返回的 base64 解码为原始 JPEG 字节，供上传 body 使用 */
function base64ToUint8Array(base64: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes;
}

/** 无 base64 时：用 XHR 把本地 file:// 读成 ArrayBuffer，再转成 Uint8Array */
function uriToUint8Array(uri: string): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.onload = () => {
      const buffer = xhr.response as ArrayBuffer;
      resolve(new Uint8Array(buffer));
    };

    xhr.onerror = () => {
      reject(new Error("Failed to read image."));
    };

    xhr.responseType = "arraybuffer";
    xhr.open("GET", uri, true);
    xhr.send();
  });
}

/**
 * 用 Storage REST + ID Token 直传字节（RN/Hermes 下 uploadBytes 易触发 Blob 路径崩溃）。
 * body 需为「整块 buffer」：若 Uint8Array 是切片视图则 copy 一份再传。
 */
async function uploadOnePhoto(uid: string, item: PhotoItem, index: number) {
  const path = `users/${uid}/profile/${Date.now()}_${index}.jpg`;

  const bytes = item.base64
    ? base64ToUint8Array(item.base64)
    : await uriToUint8Array(item.uri);

  const user = auth.currentUser;
  if (!user) {
    throw new Error("Not logged in");
  }

  const token = await user.getIdToken();
  const uploadUrl = `https://firebasestorage.googleapis.com/v0/b/${storageBucket}/o?name=${encodeURIComponent(path)}`;

  // 避免 ArrayBuffer 上的「子视图」导致 fetch body 长度/偏移不对
  const body =
    bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
      ? bytes
      : bytes.slice();

  const res = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "image/jpeg",
    },
    body: body as unknown as BodyInit,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text);
  }

  const storageRef = ref(storage, path);
  return getDownloadURL(storageRef);
}

export default function OnboardingStep5() {
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [loading, setLoading] = useState(false);

  const pickPhotos = async () => {
    if (
      typeof ImagePicker.requestMediaLibraryPermissionsAsync !== "function" ||
      typeof ImagePicker.launchImageLibraryAsync !== "function"
    ) {
      alert(
        "Photo library is not linked in this build. Run: npx expo run:ios --device"
      );
      return;
    }

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (permission.status !== "granted") {
        alert("Permission is required.");
        return;
      }

      const remaining = MAX_PHOTOS - photos.length;

      if (remaining <= 0) {
        return;
      }

      // base64: 选图后直接拿到可解码的字节源，减少仅依赖 uri 时的兼容问题
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 0.85,
        base64: true,
      });

      if (result.canceled) {
        return;
      }

      const assets = result.assets;

      if (!assets || assets.length === 0) {
        alert("No photos selected.");
        return;
      }

      const newPhotos = assets.map((item) => ({
        uri: item.uri, // 九宫格预览
        base64: item.base64 || undefined, // 上传时优先走 base64→字节
      }));

      setPhotos((prev) => [...prev, ...newPhotos].slice(0, MAX_PHOTOS));
    } catch (error) {
      if (error instanceof Error) {
        alert(error.message);
      } else {
        alert("Failed to open photo library.");
      }
    }
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleContinue = async () => {
    if (photos.length < MIN_PHOTOS) {
      alert(`Please select at least ${MIN_PHOTOS} photo(s).`);
      return;
    }

    const user = auth.currentUser;

    if (!user) {
      router.replace("/landing");
      return;
    }

    setLoading(true);

    try {
      const urls = await Promise.all(
        photos.map((item, index) => uploadOnePhoto(user.uid, item, index))
      );

      await updateDoc(doc(db, "users", user.uid), {
        photoUrls: urls,
        onboardingCompleted: true,
      });

      router.replace("/(tabs)");
    } catch (error) {
      if (error instanceof Error) {
        alert(error.message);
      } else {
        alert("Upload failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Text style={styles.backArrow}>←</Text>
      </TouchableOpacity>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.eyebrow}>SHOW YOURSELF</Text>
          <Text variant="headlineMedium" style={styles.title}>
            Add photos
          </Text>
          <Text style={styles.subtitle}>
            Add up to {MAX_PHOTOS} photos.
          </Text>
        </View>

        {/* 固定 9 格：已选按顺序填满；仅「下一格」可点添加，其余空位占位（保持九宫视觉） */}
        <View style={styles.gridWrap}>
          <View style={styles.grid}>
            {Array.from({ length: MAX_PHOTOS }, (_, index) => {
              const item = photos[index];
              const canAdd = photos.length < MAX_PHOTOS;
              /** 只允许在当前长度对应的格子打开相册，避免中间空洞 */
              const isNext = index === photos.length;

              if (item) {
                return (
                  <View
                    key={index}
                    style={[styles.cell, { width: CELL_SIZE, height: CELL_SIZE }]}
                  >
                    <Image
                      source={{ uri: item.uri }}
                      style={styles.cellImage}
                      contentFit="cover"
                    />
                    <Pressable style={styles.removeButton} onPress={() => removePhoto(index)}>
                      <Text style={styles.removeText}>×</Text>
                    </Pressable>
                  </View>
                );
              }

              return (
                <Pressable
                  key={index}
                  style={[
                    styles.cell,
                    styles.emptyCell,
                    { width: CELL_SIZE, height: CELL_SIZE },
                    canAdd && isNext ? styles.activeEmpty : styles.disabledEmpty,
                  ]}
                  onPress={canAdd && isNext ? pickPhotos : undefined}
                  disabled={!(canAdd && isNext)}
                >
                  {canAdd && isNext ? (
                    <Text style={styles.plusText}>+</Text>
                  ) : (
                    <View style={styles.dot} />
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>

        <Text style={styles.countText}>
          {photos.length} / {MAX_PHOTOS} photos
        </Text>

        {photos.length < MAX_PHOTOS && (
          <Button mode="outlined" onPress={pickPhotos} style={styles.addButton} textColor={RED}>
            {photos.length === 0 ? "Select from gallery" : "Add more photos"}
          </Button>
        )}

        <Button
          mode="contained"
          onPress={handleContinue}
          loading={loading}
          disabled={loading || photos.length < MIN_PHOTOS}
          style={styles.doneButton}
        >
          Done
        </Button>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FAFAFB",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 40,
  },
  backButton: {
    position: "absolute",
    left: 24,
    top: 56,
    zIndex: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  backArrow: {
    fontSize: 20,
    color: DARK,
  },
  header: {
    marginTop: 44,
    marginBottom: 20,
  },
  eyebrow: {
    color: RED,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 6,
  },
  title: {
    color: DARK,
    fontWeight: "700",
    marginBottom: 8,
  },
  subtitle: {
    color: GRAY,
    lineHeight: 22,
  },
  /** 九宫格外层：水平居中 */
  gridWrap: {
    alignItems: "center",
    marginBottom: 16,
  },
  /** 3×3：横向排布 + 换行；gap 与 CELL_SIZE 一起决定总宽 */
  grid: {
    width: GRID_WIDTH,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GAP,
  },
  /** 单格容器：圆角裁剪封面图 */
  cell: {
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#ECEFF1",
  },
  cellImage: {
    width: "100%",
    height: "100%",
  },
  /** 已选图右上角删除 */
  removeButton: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(0,0,0,0.65)",
    alignItems: "center",
    justifyContent: "center",
  },
  removeText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },
  /** 空格子基础：虚线框占位 */
  emptyCell: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  /** 下一个可添加格：高亮 + 显示 + */
  activeEmpty: {
    borderColor: "rgba(157,34,53,0.45)",
    borderStyle: "dashed",
    backgroundColor: "rgba(157,34,53,0.06)",
  },
  /** 未轮到或未填满前的占位格：弱样式小圆点 */
  disabledEmpty: {
    borderColor: "rgba(0,0,0,0.06)",
    backgroundColor: "#F3F4F6",
  },
  plusText: {
    fontSize: 28,
    color: RED,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(0,0,0,0.12)",
  },
  countText: {
    textAlign: "center",
    color: DARK,
    fontWeight: "700",
    marginBottom: 12,
  },
  addButton: {
    marginBottom: 12,
    borderColor: RED,
  },
  doneButton: {
    borderRadius: 14,
    backgroundColor: RED,
  },
});
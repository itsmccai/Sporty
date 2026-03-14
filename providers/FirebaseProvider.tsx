import React from "react";
import "../lib/firebase"; // 初始化 Firebase，供 Auth 与 Firestore 使用

/**
 * Firebase 提供者：仅负责在应用启动时完成 Firebase 初始化，
 * 子组件可通过 getAuth()、getFirestore() 等直接使用
 */
export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

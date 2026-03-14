import {
  getApps,
  initializeApp,
  type FirebaseApp,
} from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

/**
 * Firebase 项目配置
 */
const firebaseConfig = {
  apiKey: "AIzaSyBp6iFtjnbPkQsJqAfe5cM37N5A9lXufIs",
  authDomain: "sporty-demo-b1a23.firebaseapp.com",
  projectId: "sporty-demo-b1a23",
  storageBucket: "sporty-demo-b1a23.firebasestorage.app",
  messagingSenderId: "415831578054",
  appId: "1:415831578054:web:c5e5c72e4e63382f128ec7"
};

// 只初始化一次，避免重复初始化
let app: FirebaseApp;
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0] as FirebaseApp;
}

/**
 * 获取 Auth 实例（登录、注册等）
 */
export const auth = getAuth(app);

/**
 * 获取 Firestore 实例（读写数据库）
 * 在需要读写的页面： import { db } from '@/lib/firebase'
 * 然后使用 doc(), collection(), getDoc(), setDoc() 等
 */
export const db = getFirestore(app);

export { app };

import {
  getApps,
  initializeApp,
  type FirebaseApp,
} from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyBp6iFtjnbPkQsJqAfe5cM37N5A9lXufIs",
  authDomain: "sporty-demo-b1a23.firebaseapp.com",
  projectId: "sporty-demo-b1a23",
  storageBucket: "sporty-demo-b1a23.firebasestorage.app",
  messagingSenderId: "415831578054",
  appId: "1:415831578054:web:c5e5c72e4e63382f128ec7",
};

let app: FirebaseApp;
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0] as FirebaseApp;
}

/**
 * Default in-memory auth. To persist login across restarts, add
 * @react-native-async-storage/async-storage, then rebuild the dev client
 * (`npx expo run:ios`) and use initializeAuth + getReactNativePersistence.
 */
export const auth = getAuth(app);

export const db = getFirestore(app);

export const storage = getStorage(app);

export const storageBucket = firebaseConfig.storageBucket;

export { app };

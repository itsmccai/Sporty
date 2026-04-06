import { db } from "@/lib/firebase";
import { chatIdFor } from "@/lib/matchmaking";
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";

export { chatIdFor };

/** Firestore `chats/{chatId}` id for an activity group room */
export function activityGroupChatId(activityId: string): string {
  return `act_${activityId}`;
}

export type ChatMessage = {
  id: string;
  text: string;
  senderId: string;
  createdAt: Date | null;
};

export function subscribeMessages(
  chatId: string,
  onNext: (messages: ChatMessage[]) => void,
  onError?: (e: Error) => void
) {
  return onSnapshot(
    collection(db, "chats", chatId, "messages"),
    (snap) => {
      const list: ChatMessage[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const text = typeof data.text === "string" ? data.text : "";
          const senderId = typeof data.senderId === "string" ? data.senderId : "";
          const ts = data.createdAt;
          const createdAt =
            ts && typeof (ts as { toDate?: () => Date }).toDate === "function"
              ? (ts as { toDate: () => Date }).toDate()
              : null;
          return { id: d.id, text, senderId, createdAt };
        })
        .sort(
          (a, b) =>
            (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0)
        );
      onNext(list);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function sendChatMessage(
  chatId: string,
  senderId: string,
  text: string
): Promise<void> {
  const trimmed = text.trim();
  if (!trimmed) return;
  const batch = writeBatch(db);
  const msgRef = doc(collection(db, "chats", chatId, "messages"));
  batch.set(msgRef, {
    text: trimmed,
    senderId,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, "chats", chatId), {
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

import { db } from "@/lib/firebase";
import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";

/** Stable id for a pair (same as chats/{id}). */
export function chatIdFor(a: string, b: string) {
  return a < b ? `${a}_${b}` : `${b}_${a}`;
}

/**
 * Peer IDs where you liked them AND they liked you (uses `fromUid` / `toUid` fields,
 * not document id — avoids false positives if id format and fields ever diverge).
 */
export async function getMutualPeerIds(uid: string): Promise<Set<string>> {
  const [outSnap, inSnap] = await Promise.all([
    getDocs(query(collection(db, "likes"), where("fromUid", "==", uid))),
    getDocs(query(collection(db, "likes"), where("toUid", "==", uid))),
  ]);
  const iLiked = new Set<string>();
  outSnap.forEach((d) => {
    const to = d.data().toUid;
    if (typeof to === "string") iLiked.add(to);
  });
  const likedMe = new Set<string>();
  inSnap.forEach((d) => {
    const from = d.data().fromUid;
    if (typeof from === "string") likedMe.add(from);
  });
  const mutual = new Set<string>();
  for (const id of iLiked) {
    if (likedMe.has(id)) mutual.add(id);
  }
  return mutual;
}

/** Both people liked each other (intersection of outgoing + incoming likes). */
export async function hasMutualLike(uidA: string, uidB: string): Promise<boolean> {
  const mutual = await getMutualPeerIds(uidA);
  return mutual.has(uidB);
}

async function recordLikeAndMaybeMatch(fromUid: string, toUid: string) {
  const likeId = `${fromUid}_${toUid}`;
  await setDoc(
    doc(db, "likes", likeId),
    {
      fromUid,
      toUid,
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );

  const reverseId = `${toUid}_${fromUid}`;
  const reverseSnap = await getDoc(doc(db, "likes", reverseId));
  if (!reverseSnap.exists) return;

  const sorted = [fromUid, toUid].sort();
  const cid = chatIdFor(fromUid, toUid);
  await setDoc(
    doc(db, "chats", cid),
    {
      chatType: "dm",
      participants: sorted,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

/**
 * Persist swipes on your own user doc (`swipedUserIds`) so you can see it in Console
 * and Refresh does not show the same people again.
 * Right swipe also records a like and may create a chat when mutual.
 */
export async function recordSwipe(
  fromUid: string,
  toUid: string,
  direction: "left" | "right"
) {
  if (fromUid === toUid) return;

  await updateDoc(doc(db, "users", fromUid), {
    swipedUserIds: arrayUnion(toUid),
  });

  if (direction === "right") {
    await recordLikeAndMaybeMatch(fromUid, toUid);
  }
}

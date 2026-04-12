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

// 生成唯一的聊天 ID
export function chatIdFor(a: string, b: string) 
{
  if (a < b) {
    // 如果 a 比较小，就拼成 a_b
    return a + "_" + b;
  } else {
    // 否则就把 b 放在前面，拼成 b_a
    return b + "_" + a;
  }
}
// 找到互相匹配的好友 ID
export async function getMutualPeerIds(uid: string) {
  //  用同一个uid 找到这个uid喜欢的人 和 这个喜欢这个uid的人
  const [outSnap, inSnap] = await Promise.all
  ([
    getDocs(query(collection(db, "likes"), where("fromUid", "==", uid))),
    getDocs(query(collection(db, "likes"), where("toUid", "==", uid))),
  ]);
  //保存在两个数组里
  const iLiked: string[] = []; // 我喜欢的
  const likedMe: string[] = []; // 喜欢我的

  // 把 uid 放进数组里
  //1.我喜欢的
  outSnap.forEach((doc) => 
    {
    let data = doc.data();
    iLiked.push(data.toUid);
  });
  //2.喜欢我的
  inSnap.forEach((doc) => 
    {
    let data = doc.data();
    likedMe.push(data.fromUid);
  });

  let result = new Set<string>();

  for (let i = 0; i < iLiked.length; i++) 
  {
    let personId = iLiked[i];
    
      // 找两个名单里都有的人 这样为一个成功的match
    if (likedMe.indexOf(personId) !== -1) 
    {
      result.add(personId);
    }
  }

  return result;
}


// 处理匹配逻辑：记录 Like 并在成功时开通聊天室
async function handleMatch(from: string, to: string) 
{
  const likeId = from + "_" + to;
    
  await setDoc(doc(db, "likes", likeId), 
  {
    fromUid: from,
    toUid: to,
    createdAt: serverTimestamp(),
  }, { merge: true });

  // 检查对方是不是也喜欢我
  const reverseLikeId = to + "_" + from;
  const reverseLikeRef = doc(db, "likes", reverseLikeId);
  const reverseSnap = await getDoc(reverseLikeRef);  
  if (!reverseSnap.exists()) return;

  // match成功 生成chat
  const cid = chatIdFor(from, to);
  await setDoc(doc(db, "chats", cid), 
  {
    chatType: "dm",
    participants: [from, to].sort(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

// 记录滑卡动作
export async function recordSwipe(uid: string, targetId: string, dir: "left" | "right") 
{
  if (uid === targetId) return;

  // 先把滑过的人存到用户表，防止刷新又刷出来
  await updateDoc(doc(db, "users", uid), 
  {
    swipedUserIds: arrayUnion(targetId),
  });

  // 如果是右滑，走匹配逻辑
  if (dir === "right") 
    {
    await handleMatch(uid, targetId);
  }
}
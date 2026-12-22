import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  collection,
  query,
  where,
  limit,
  getDocs,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

const DUEL_COLLECTION = "duelRooms";

const sanitizeQuestions = (questions = []) =>
  questions.slice(0, 5).map((q, idx) => ({
    id: q.id || `q_${idx}`,
    question: q.question || q.stem || "",
    options: Array.isArray(q.options) ? q.options.slice(0, 4) : [],
    answerIndex: typeof q.answerIndex === "number" ? q.answerIndex : 0,
    hint: q.hint || q.explanation || "",
  }));

export const duelService = {
  /**
   * Create a live 1v1 room in Firestore (private or public matchmaking).
   */
  async createRoom({ roomCode, user, profile, questions, isPublic = false }) {
    const cleanCode = String(roomCode || "").trim().toUpperCase();
    if (!cleanCode) throw new Error("রুম কোড খালি রাখা যাবে না।");
    if (!user?.uid) throw new Error("লাইভ ডুয়েল খেলতে আগে লগইন করুন।");

    const ref = doc(db, DUEL_COLLECTION, cleanCode);
    const payload = {
      roomCode: cleanCode,
      isPublic: Boolean(isPublic),
      status: "waiting", // waiting | playing | finished
      roundDurationSec: 12,
      createdAt: serverTimestamp(),
      createdAtMs: Date.now(),
      questions: sanitizeQuestions(questions),
      host: {
        uid: user.uid,
        name: user.displayName || profile?.displayName || "হোস্ট",
        photoURL: user.photoURL || null,
        score: 0,
        currentIdx: 0,
        finished: false,
      },
      guest: null,
    };

    await setDoc(ref, payload);
    return { roomCode: cleanCode, role: "host", room: payload };
  },

  /**
   * Join an existing live 1v1 room by code.
   */
  async joinRoom({ roomCode, user, profile }) {
    const cleanCode = String(roomCode || "").trim().toUpperCase();
    if (!cleanCode) throw new Error("রুম কোড লিখুন।");
    if (!user?.uid) throw new Error("লাইভ ডুয়েল খেলতে আগে লগইন করুন।");

    const ref = doc(db, DUEL_COLLECTION, cleanCode);
    const snap = await getDoc(ref);

    if (!snap.exists()) {
      throw new Error(`"${cleanCode}" রুমটি পাওয়া যায়নি। বন্ধুকে আগে 'রুম তৈরি করুন' বাটনে ক্লিক করতে বলুন।`);
    }

    const data = snap.data();

    // Host rejoining own room
    if (data.host?.uid === user.uid) {
      return { roomCode: cleanCode, role: "host", room: data };
    }

    // Guest rejoining own room
    if (data.guest?.uid === user.uid) {
      return { roomCode: cleanCode, role: "guest", room: data };
    }

    if (data.status === "finished") {
      throw new Error("এই রুমের ম্যাচ ইতোমধ্যে শেষ হয়ে গেছে। নতুন রুম কোড তৈরি করুন।");
    }

    if (data.guest && data.guest.uid !== user.uid) {
      throw new Error("এই রুমে ইতোমধ্যে ২ জন খেলোয়াড় যুক্ত আছে।");
    }

    const guestPayload = {
      uid: user.uid,
      name: user.displayName || profile?.displayName || "চ্যালেঞ্জার",
      photoURL: user.photoURL || null,
      score: 0,
      currentIdx: 0,
      finished: false,
    };

    await updateDoc(ref, {
      guest: guestPayload,
      status: "playing",
      startedAtMs: Date.now(),
    });

    return {
      roomCode: cleanCode,
      role: "guest",
      room: { ...data, guest: guestPayload, status: "playing" },
    };
  },

  /**
   * Find an open public room created within the last 90 seconds, or return null.
   */
  async findPublicRoom(currentUid) {
    if (!currentUid) return null;
    try {
      const q = query(
        collection(db, DUEL_COLLECTION),
        where("isPublic", "==", true),
        where("status", "==", "waiting"),
        limit(10)
      );
      const snap = await getDocs(q);
      const cutoff = Date.now() - 90 * 1000;
      for (const d of snap.docs) {
        const data = d.data();
        if (data.host?.uid !== currentUid && (data.createdAtMs || 0) >= cutoff) {
          return data.roomCode || d.id;
        }
      }
      return null;
    } catch {
      return null;
    }
  },

  /**
   * Subscribe to live room updates.
   */
  subscribeRoom(roomCode, onData, onError) {
    const cleanCode = String(roomCode || "").trim().toUpperCase();
    const ref = doc(db, DUEL_COLLECTION, cleanCode);
    return onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          onData(snap.data());
        } else {
          onData(null);
        }
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  },

  /**
   * Update a player's live score & progress after answering a round.
   */
  async updatePlayerProgress({ roomCode, role, score, nextIdx, finished = false }) {
    const cleanCode = String(roomCode || "").trim().toUpperCase();
    const ref = doc(db, DUEL_COLLECTION, cleanCode);
    const prefix = role === "host" ? "host" : "guest";

    await updateDoc(ref, {
      [`${prefix}.score`]: score,
      [`${prefix}.currentIdx`]: nextIdx,
      [`${prefix}.finished`]: finished,
    });
  },

  /**
   * Mark room finished.
   */
  async markRoomFinished(roomCode) {
    const cleanCode = String(roomCode || "").trim().toUpperCase();
    const ref = doc(db, DUEL_COLLECTION, cleanCode);
    try {
      await updateDoc(ref, {
        status: "finished",
        finishedAtMs: Date.now(),
      });
    } catch {
      // Ignore if already updated
    }
  },
};

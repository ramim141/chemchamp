import { db, auth } from "./firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

/**
 * Lightweight Admin Activity Audit Logger.
 * Never throws or blocks admin actions if logging fails.
 */
export async function logAdminAction(action, target = "", details = "") {
  try {
    const currentUser = auth?.currentUser;
    await addDoc(collection(db, "adminAuditLogs"), {
      action: String(action || "ACTION"),
      target: String(target || ""),
      details: String(details || ""),
      actorUid: currentUser?.uid || "",
      actorName: currentUser?.displayName || "সুপার অ্যাডমিন",
      actorEmail: currentUser?.email || "",
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn("[AdminAudit] Log skipped:", err?.message || err);
  }
}

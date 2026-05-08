import {
  collection,
  doc,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
  updateDoc,
  addDoc,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db, isFirebaseConfigured } from "../lib/firebase";

const CLIENT_ID = import.meta.env.VITE_CLIENT_ID?.trim() || "";

export type LeadStatus = "new" | "contacted" | "quoted" | "in_progress" | "closed" | "lost";

export type Lead = {
  id: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  message: string;
  status: LeadStatus;
  read: boolean;
  notes: string;
  clientId: string;
  /** Painting-specific fields */
  propertyType?: string;
  estimatedArea?: string;
  urgency?: string;
  suburb?: string;
  statusHistory: Array<{ status: LeadStatus; timestamp: Date }>;
  createdAt: Date;
};

function docToLead(id: string, data: Record<string, any>): Lead {
  return {
    id,
    name: data.name ?? "",
    email: data.email ?? "",
    phone: data.phone ?? "",
    service: data.service ?? "",
    message: data.message ?? "",
    status: data.status ?? "new",
    read: data.read ?? false,
    notes: data.notes ?? "",
    clientId: data.clientId ?? "",
    propertyType: data.propertyType ?? "",
    estimatedArea: data.estimatedArea ?? "",
    urgency: data.urgency ?? "",
    suburb: data.suburb ?? "",
    statusHistory: (data.statusHistory ?? []).map((h: any) => ({
      status: h.status,
      timestamp: h.timestamp instanceof Timestamp ? h.timestamp.toDate() : new Date(h.timestamp),
    })),
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
  };
}

export const leadService = {
  /**
   * Real-time subscription to all leads for this tenant, newest first.
   */
  subscribe(callback: (leads: Lead[]) => void): () => void {
    if (!isFirebaseConfigured || !CLIENT_ID) {
      console.warn("[leadService] Firebase not configured — subscription skipped.");
      return () => {};
    }
    const q = query(
      collection(db, `leads/${CLIENT_ID}`),
      orderBy("createdAt", "desc"),
    );
    return onSnapshot(
      q,
      (snap) => {
        callback(snap.docs.map((d) => docToLead(d.id, d.data())));
      },
      (err) => {
        console.error("[leadService] subscribe error:", err);
        // Fallback: try without subcollection pattern
        if (err.code === "failed-precondition" || err.code === "permission-denied") {
          console.warn("[leadService] Trying flat collection pattern...");
          const fallbackQ = query(
            collection(db, "leads"),
            where("clientId", "==", CLIENT_ID),
            orderBy("createdAt", "desc"),
          );
          onSnapshot(fallbackQ, (snap) => {
            callback(snap.docs.map((d) => docToLead(d.id, d.data())));
          });
        }
      },
    );
  },

  /**
   * One-shot list of all leads.
   */
  async listLeads(): Promise<Lead[]> {
    if (!isFirebaseConfigured || !CLIENT_ID) return [];
    try {
      const q = query(
        collection(db, `leads/${CLIENT_ID}`),
        orderBy("createdAt", "desc"),
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => docToLead(d.id, d.data()));
    } catch {
      // Fallback to flat collection
      try {
        const q = query(
          collection(db, "leads"),
          where("clientId", "==", CLIENT_ID),
          orderBy("createdAt", "desc"),
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => docToLead(d.id, d.data()));
      } catch (err) {
        console.error("[leadService] listLeads:", err);
        return [];
      }
    }
  },

  /**
   * Update lead status and track history.
   */
  async updateStatus(leadId: string, status: LeadStatus): Promise<void> {
    if (!isFirebaseConfigured || !CLIENT_ID) return;
    try {
      const ref = doc(db, `leads/${CLIENT_ID}`, leadId);
      await updateDoc(ref, { status });
    } catch {
      try {
        const ref = doc(db, "leads", leadId);
        await updateDoc(ref, { status });
      } catch (err) {
        console.error("[leadService] updateStatus:", err);
        throw err;
      }
    }
  },

  /**
   * Update lead notes.
   */
  async updateNotes(leadId: string, notes: string): Promise<void> {
    if (!isFirebaseConfigured || !CLIENT_ID) return;
    try {
      const ref = doc(db, `leads/${CLIENT_ID}`, leadId);
      await updateDoc(ref, { notes });
    } catch {
      try {
        const ref = doc(db, "leads", leadId);
        await updateDoc(ref, { notes });
      } catch (err) {
        console.error("[leadService] updateNotes:", err);
        throw err;
      }
    }
  },

  /**
   * Mark lead as read/unread.
   */
  async markRead(leadId: string, read: boolean): Promise<void> {
    if (!isFirebaseConfigured || !CLIENT_ID) return;
    try {
      const ref = doc(db, `leads/${CLIENT_ID}`, leadId);
      await updateDoc(ref, { read });
    } catch {
      try {
        const ref = doc(db, "leads", leadId);
        await updateDoc(ref, { read });
      } catch (err) {
        console.error("[leadService] markRead:", err);
      }
    }
  },

  /**
   * Create a lead from the frontend (fallback if API write fails).
   */
  async createLead(data: {
    name: string;
    email: string;
    phone: string;
    service: string;
    message: string;
  }): Promise<string> {
    if (!isFirebaseConfigured || !CLIENT_ID) return "";
    try {
      const ref = await addDoc(collection(db, `leads/${CLIENT_ID}`), {
        ...data,
        status: "new",
        read: false,
        notes: "",
        clientId: CLIENT_ID,
        statusHistory: [],
        createdAt: serverTimestamp(),
      });
      return ref.id;
    } catch (err) {
      console.error("[leadService] createLead:", err);
      return "";
    }
  },
};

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

function createDemoLeads(): Lead[] {
  const now = Date.now();
  const day = 86400000;
  return [
    {
      id: "demo-1", name: "Sarah Mitchell", email: "sarah.m@email.com", phone: "0412 345 678",
      service: "Exterior painting", message: "Hi, we need the full exterior of our weatherboard home repainted. It's a 3-bedroom single storey in Bondi. The current paint is peeling badly. Can you come for a quote this week?",
      status: "new", read: false, notes: "", clientId: "demo",
      propertyType: "house", estimatedArea: "220", urgency: "1-2weeks", suburb: "Bondi",
      statusHistory: [], createdAt: new Date(now - 1 * day),
    },
    {
      id: "demo-2", name: "James Wong", email: "james.w@email.com", phone: "0423 456 789",
      service: "Interior painting", message: "Looking to repaint 4 bedrooms and the living area. We just bought the place and the walls are in rough shape. Neutral tones preferred.",
      status: "contacted", read: true, notes: "Called back, booked inspection for Thursday 2pm.", clientId: "demo",
      propertyType: "apartment", estimatedArea: "95", urgency: "1month", suburb: "Surry Hills",
      statusHistory: [{ status: "new" as LeadStatus, timestamp: new Date(now - 4 * day) }], createdAt: new Date(now - 3 * day),
    },
    {
      id: "demo-3", name: "Linda Chen", email: "linda.chen@email.com", phone: "0434 567 890",
      service: "Exterior painting", message: "Two-storey rendered home needs full exterior repaint. About 310sqm. Prefer a modern grey palette with white trim.",
      status: "quoted", read: true, notes: "Quote sent: $8,200 for full exterior including prep. Taubmans Endure.", clientId: "demo",
      propertyType: "house", estimatedArea: "310", urgency: "flexible", suburb: "Parramatta",
      statusHistory: [
        { status: "new" as LeadStatus, timestamp: new Date(now - 8 * day) },
        { status: "contacted" as LeadStatus, timestamp: new Date(now - 6 * day) },
      ], createdAt: new Date(now - 7 * day),
    },
    {
      id: "demo-4", name: "Mark Davidson", email: "mark.d@realestate.com.au", phone: "0445 678 901",
      service: "Interior painting", message: "Property manager here. We have a rental property that needs a full interior repaint before new tenants move in. 3-bed townhouse, approx 140sqm. Need it done ASAP.",
      status: "in_progress", read: true, notes: "Started Monday. Crew of 3. Dulux Wash & Wear throughout. ETA Friday.", clientId: "demo",
      propertyType: "townhouse", estimatedArea: "140", urgency: "asap", suburb: "Chatswood",
      statusHistory: [
        { status: "new" as LeadStatus, timestamp: new Date(now - 14 * day) },
        { status: "contacted" as LeadStatus, timestamp: new Date(now - 13 * day) },
        { status: "quoted" as LeadStatus, timestamp: new Date(now - 11 * day) },
      ], createdAt: new Date(now - 14 * day),
    },
    {
      id: "demo-5", name: "Rebecca Taylor", email: "bec.taylor@gmail.com", phone: "0456 789 012",
      service: "Deck & fence staining", message: "Our timber deck and back fence need restaining. Deck is about 45sqm, fence is 20m long. Happy to go with your recommendation on products.",
      status: "closed", read: true, notes: "Completed. Used Intergrain UltraDeck. Customer very happy, asked for a Google review.", clientId: "demo",
      propertyType: "house", estimatedArea: "45", urgency: "flexible", suburb: "Manly",
      statusHistory: [
        { status: "new" as LeadStatus, timestamp: new Date(now - 21 * day) },
        { status: "contacted" as LeadStatus, timestamp: new Date(now - 20 * day) },
        { status: "quoted" as LeadStatus, timestamp: new Date(now - 18 * day) },
        { status: "in_progress" as LeadStatus, timestamp: new Date(now - 12 * day) },
      ], createdAt: new Date(now - 21 * day),
    },
    {
      id: "demo-6", name: "Tom Richards", email: "tom.r@outlook.com", phone: "0467 890 123",
      service: "Commercial painting", message: "Office fit-out needs painting. About 200sqm of walls and ceiling. Low-VOC paint required as staff will be working nearby.",
      status: "lost", read: true, notes: "Went with a cheaper quote. Follow up in 6 months.", clientId: "demo",
      propertyType: "commercial", estimatedArea: "200", urgency: "1-2weeks", suburb: "Marrickville",
      statusHistory: [
        { status: "new" as LeadStatus, timestamp: new Date(now - 16 * day) },
        { status: "contacted" as LeadStatus, timestamp: new Date(now - 15 * day) },
        { status: "quoted" as LeadStatus, timestamp: new Date(now - 13 * day) },
      ], createdAt: new Date(now - 16 * day),
    },
  ];
}

export const leadService = {
  /**
   * Real-time subscription to all leads for this tenant, newest first.
   */
  subscribe(callback: (leads: Lead[]) => void): () => void {
    if (!isFirebaseConfigured || !CLIENT_ID) {
      // Demo mode: provide sample data
      callback(createDemoLeads());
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

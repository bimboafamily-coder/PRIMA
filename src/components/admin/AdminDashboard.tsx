import React, { useState, useEffect, useMemo } from "react";
import {
  LayoutDashboard,
  Users,
  Inbox,
  Settings,
  LogOut,
  Search,
  Download,
  ChevronLeft,
  Mail,
  MailOpen,
  Phone,
  Calendar,
  FileText,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import { signOut } from "firebase/auth";
import { auth } from "../../lib/firebase";
import { leadService, type Lead, type LeadStatus } from "../../services/leads";
import { siteConfig } from "../../config/site";
import AiTab from "./AiTab";

type Tab = "overview" | "leads" | "inbox" | "ai" | "settings";

const STATUS_LABELS: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  quoted: "Quoted",
  in_progress: "In Progress",
  closed: "Closed",
  lost: "Lost",
};

const STATUS_COLORS: Record<LeadStatus, string> = {
  new: "bg-blue-100 text-blue-700",
  contacted: "bg-yellow-100 text-yellow-700",
  quoted: "bg-purple-100 text-purple-700",
  in_progress: "bg-orange-100 text-orange-700",
  closed: "bg-green-100 text-green-700",
  lost: "bg-red-100 text-red-700",
};

const ALL_STATUSES: LeadStatus[] = ["new", "contacted", "quoted", "in_progress", "closed", "lost"];

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-AU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function exportCSV(leads: Lead[]) {
  const headers = ["Name", "Email", "Phone", "Service", "Status", "Date", "Notes"];
  const rows = leads.map((l) => [
    l.name,
    l.email,
    l.phone,
    l.service,
    STATUS_LABELS[l.status],
    l.createdAt.toISOString().slice(0, 10),
    l.notes.replace(/"/g, '""'),
  ]);
  const csv = [headers, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Overview Tab ────────────────────────────────────────────────────────────
function OverviewTab({ leads }: { leads: Lead[] }) {
  const counts = useMemo(() => {
    const c: Record<string, number> = { new: 0, contacted: 0, quoted: 0, in_progress: 0, closed: 0, lost: 0 };
    leads.forEach((l) => { c[l.status] = (c[l.status] ?? 0) + 1; });
    return c;
  }, [leads]);

  const recentLeads = useMemo(() => leads.slice(0, 5), [leads]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-900">Dashboard Overview</h2>
        <button
          onClick={() => exportCSV(leads)}
          className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-orange-500 transition-colors"
        >
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {ALL_STATUSES.map((s) => (
          <div key={s} className="rounded-xl border border-slate-200 bg-white p-4 text-center">
            <p className="text-2xl font-black text-slate-900">{counts[s] ?? 0}</p>
            <p className="mt-1 text-xs font-bold uppercase tracking-wider text-slate-400">
              {STATUS_LABELS[s]}
            </p>
          </div>
        ))}
      </div>

      {/* Recent Leads */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-4">
          <h3 className="font-bold text-slate-900">Recent Leads</h3>
        </div>
        {recentLeads.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-400">No leads yet.</p>
        ) : (
          <div className="divide-y divide-slate-50">
            {recentLeads.map((lead) => (
              <div key={lead.id} className="flex items-center justify-between p-4">
                <div>
                  <p className="font-semibold text-slate-900">{lead.name}</p>
                  <p className="text-xs text-slate-400">{lead.service} · {formatDate(lead.createdAt)}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_COLORS[lead.status]}`}>
                  {STATUS_LABELS[lead.status]}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Leads Tab ───────────────────────────────────────────────────────────────
function LeadsTab({ leads }: { leads: Lead[] }) {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    if (!search.trim()) return leads;
    const lower = search.toLowerCase();
    return leads.filter(
      (l) =>
        l.name.toLowerCase().includes(lower) ||
        l.email.toLowerCase().includes(lower) ||
        l.phone.includes(search),
    );
  }, [leads, search]);

  const selected = useMemo(() => leads.find((l) => l.id === selectedId) ?? null, [leads, selectedId]);

  useEffect(() => {
    if (selected) setNotes(selected.notes);
  }, [selected]);

  const handleStatusChange = async (leadId: string, status: LeadStatus) => {
    try {
      await leadService.updateStatus(leadId, status);
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedId) return;
    setSaving(true);
    try {
      await leadService.updateNotes(selectedId, notes);
    } catch (err) {
      console.error("Failed to save notes:", err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      {/* List Panel */}
      <div className="w-80 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white flex flex-col">
        <div className="border-b border-slate-100 p-3">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search leads..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-orange-400/25"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-slate-50">
          {filtered.length === 0 ? (
            <p className="p-4 text-center text-sm text-slate-400">No leads found.</p>
          ) : (
            filtered.map((lead) => (
              <button
                key={lead.id}
                onClick={() => setSelectedId(lead.id)}
                className={`w-full p-3 text-left transition-colors hover:bg-slate-50 ${selectedId === lead.id ? "bg-orange-50 border-l-2 border-orange-400" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-sm text-slate-900 truncate">{lead.name}</p>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_COLORS[lead.status]}`}>
                    {STATUS_LABELS[lead.status]}
                  </span>
                </div>
                <p className="text-xs text-slate-400 truncate mt-0.5">{lead.service}</p>
                <p className="text-[10px] text-slate-300 mt-0.5">{formatDate(lead.createdAt)}</p>
              </button>
            ))
          )}
        </div>
        <div className="border-t border-slate-100 p-3">
          <button
            onClick={() => exportCSV(filtered)}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 transition-colors"
          >
            <Download size={12} /> Export CSV ({filtered.length})
          </button>
        </div>
      </div>

      {/* Detail Panel */}
      <div className="flex-1 overflow-y-auto rounded-xl border border-slate-200 bg-white">
        {!selected ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-slate-400">Select a lead to view details</p>
          </div>
        ) : (
          <div className="p-6 space-y-6">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">{selected.name}</h3>
                <p className="text-sm text-slate-400">{selected.service}</p>
              </div>
              <button
                onClick={() => setSelectedId(null)}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-900"
              >
                <ChevronLeft size={14} /> Back
              </button>
            </div>

            {/* Contact Info */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3">
                <Mail size={14} className="text-slate-400" />
                <span className="text-sm text-slate-700">{selected.email}</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3">
                <Phone size={14} className="text-slate-400" />
                <span className="text-sm text-slate-700">{selected.phone || "—"}</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3">
                <Calendar size={14} className="text-slate-400" />
                <span className="text-sm text-slate-700">{formatDate(selected.createdAt)}</span>
              </div>
            </div>

            {/* Status Selector */}
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-400">Status</label>
              <div className="flex flex-wrap gap-2">
                {ALL_STATUSES.map((s) => (
                  <button
                    key={s}
                    onClick={() => void handleStatusChange(selected.id, s)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition-all ${
                      selected.status === s
                        ? STATUS_COLORS[s] + " ring-2 ring-offset-1 ring-slate-300"
                        : "bg-slate-100 text-slate-400 hover:bg-slate-200"
                    }`}
                  >
                    {STATUS_LABELS[s]}
                  </button>
                ))}
              </div>
            </div>

            {/* Message */}
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-400">Original Message</label>
              <div className="rounded-lg bg-slate-50 p-4 text-sm text-slate-700 whitespace-pre-wrap">
                {selected.message || "No message provided."}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-400">Internal Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm outline-none focus:ring-2 focus:ring-orange-400/25"
                placeholder="Add internal notes about this lead..."
              />
              <button
                onClick={() => void handleSaveNotes()}
                disabled={saving}
                className="mt-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-orange-500 transition-colors disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Notes"}
              </button>
            </div>

            {/* Status History */}
            {selected.statusHistory.length > 0 && (
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-400">Status History</label>
                <div className="space-y-2">
                  {selected.statusHistory.map((h, i) => (
                    <div key={i} className="flex items-center gap-3 text-xs text-slate-500">
                      <span className={`rounded-full px-2 py-0.5 font-bold ${STATUS_COLORS[h.status]}`}>
                        {STATUS_LABELS[h.status]}
                      </span>
                      <span>{formatDate(h.timestamp)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Inbox Tab ───────────────────────────────────────────────────────────────
function InboxTab({ leads }: { leads: Lead[] }) {
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === "unread") return leads.filter((l) => !l.read);
    if (filter === "read") return leads.filter((l) => l.read);
    return leads;
  }, [leads, filter]);

  const selected = useMemo(() => leads.find((l) => l.id === selectedId) ?? null, [leads, selectedId]);

  const handleToggleRead = async (lead: Lead) => {
    try {
      await leadService.markRead(lead.id, !lead.read);
    } catch (err) {
      console.error("Failed to toggle read status:", err);
    }
  };

  // Auto-mark as read when opening
  useEffect(() => {
    if (selected && !selected.read) {
      void leadService.markRead(selected.id, true);
    }
  }, [selected]);

  const unreadCount = useMemo(() => leads.filter((l) => !l.read).length, [leads]);

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      {/* List */}
      <div className="w-80 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white flex flex-col">
        <div className="border-b border-slate-100 p-3 flex gap-2">
          {(["all", "unread", "read"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase transition-colors ${
                filter === f ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200"
              }`}
            >
              {f === "unread" ? `Unread (${unreadCount})` : f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-slate-50">
          {filtered.length === 0 ? (
            <p className="p-4 text-center text-sm text-slate-400">No messages.</p>
          ) : (
            filtered.map((lead) => (
              <button
                key={lead.id}
                onClick={() => setSelectedId(lead.id)}
                className={`w-full p-3 text-left transition-colors hover:bg-slate-50 ${selectedId === lead.id ? "bg-orange-50" : ""} ${!lead.read ? "bg-blue-50/50" : ""}`}
              >
                <div className="flex items-center gap-2">
                  {lead.read ? (
                    <MailOpen size={14} className="shrink-0 text-slate-300" />
                  ) : (
                    <Mail size={14} className="shrink-0 text-blue-500" />
                  )}
                  <p className={`text-sm truncate ${lead.read ? "text-slate-600" : "font-bold text-slate-900"}`}>
                    {lead.name}
                  </p>
                </div>
                <p className="mt-0.5 text-xs text-slate-400 truncate pl-[22px]">{lead.service}</p>
                <p className="text-[10px] text-slate-300 pl-[22px]">{formatDate(lead.createdAt)}</p>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Detail */}
      <div className="flex-1 overflow-y-auto rounded-xl border border-slate-200 bg-white">
        {!selected ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-slate-400">Select a message to read</p>
          </div>
        ) : (
          <div className="p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selected.name}</h3>
                <p className="text-sm text-slate-400">{selected.email} {selected.phone ? `• ${selected.phone}` : ""}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => void handleToggleRead(selected)}
                  className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200"
                >
                  {selected.read ? "Mark unread" : "Mark read"}
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${STATUS_COLORS[selected.status]}`}>
                {STATUS_LABELS[selected.status]}
              </span>
              <span className="text-xs text-slate-400">{selected.service}</span>
              <span className="text-xs text-slate-300">{formatDate(selected.createdAt)}</span>
            </div>
            <div className="rounded-lg bg-slate-50 p-4 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
              {selected.message || "No message content."}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Settings Tab ────────────────────────────────────────────────────────────
function SettingsTab() {
  const clientId = import.meta.env.VITE_CLIENT_ID || "(not set)";
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || "(from firebase-applet-config.json)";

  return (
    <div className="max-w-xl space-y-6">
      <h2 className="text-xl font-bold text-slate-900">Settings</h2>

      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Client ID</label>
          <p className="mt-1 font-mono text-sm text-slate-700">{clientId}</p>
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Firebase Project</label>
          <p className="mt-1 font-mono text-sm text-slate-700">{projectId}</p>
        </div>
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Admin Email</label>
          <p className="mt-1 font-mono text-sm text-slate-700">{siteConfig.adminEmail}</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
        <h3 className="font-bold text-slate-900">Firebase Console</h3>
        <p className="text-sm text-slate-500">
          Manage your Firestore database, authentication, and project settings.
        </p>
        <a
          href="https://console.firebase.google.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm font-bold text-orange-500 hover:text-orange-700"
        >
          Open Firebase Console <ExternalLink size={14} />
        </a>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 space-y-2">
        <h3 className="font-bold text-amber-800">Connect Your Own Firebase</h3>
        <p className="text-sm text-amber-700">
          Replace <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs">firebase-applet-config.json</code> in the project root with your own Firebase config.
          Get it from Firebase Console → Project Settings → Your apps → SDK setup.
        </p>
      </div>
    </div>
  );
}

// ─── Main Dashboard ──────────────────────────────────────────────────────────
type AdminDashboardProps = {
  onExit: () => void;
};

export default function AdminDashboard({ onExit }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [leads, setLeads] = useState<Lead[]>([]);

  useEffect(() => {
    const unsub = leadService.subscribe(setLeads);
    return unsub;
  }, []);

  const handleSignOut = async () => {
    if (auth) await signOut(auth);
    onExit();
  };

  const tabs: Array<{ id: Tab; label: string; icon: React.ElementType }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "leads", label: "Leads", icon: Users },
    { id: "inbox", label: "Inbox", icon: Inbox },
    { id: "ai", label: "AI Assistant", icon: Sparkles },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const unreadCount = useMemo(() => leads.filter((l) => !l.read).length, [leads]);

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 border-r border-slate-200 bg-white flex flex-col">
        <div className="p-4 border-b border-slate-100">
          <h1 className="text-sm font-black uppercase tracking-wider text-slate-900">
            {siteConfig.brand.shortName || siteConfig.brand.name}
          </h1>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Admin Panel</p>
        </div>
        <nav className="flex-1 p-2 space-y-0.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? "bg-orange-50 text-orange-600"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <tab.icon size={16} />
              {tab.label}
              {tab.id === "inbox" && unreadCount > 0 && (
                <span className="ml-auto rounded-full bg-blue-500 px-2 py-0.5 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="p-2 border-t border-slate-100 space-y-0.5">
          <button
            onClick={onExit}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400 hover:bg-slate-50 hover:text-slate-900"
          >
            <ChevronLeft size={16} /> Back to site
          </button>
          <button
            onClick={() => void handleSignOut()}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-400 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 overflow-auto">
        {activeTab === "overview" && <OverviewTab leads={leads} />}
        {activeTab === "leads" && <LeadsTab leads={leads} />}
        {activeTab === "inbox" && <InboxTab leads={leads} />}
        {activeTab === "ai" && <AiTab leads={leads} />}
        {activeTab === "settings" && <SettingsTab />}
      </main>
    </div>
  );
}

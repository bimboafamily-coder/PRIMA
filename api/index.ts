/**
 * Vercel Serverless Function — self-contained, no cross-file imports.
 * Adapted for BrushCraft Painting (house painting business in Australia).
 *
 * Required environment variables:
 *   VITE_CLIENT_ID            — Tenant scoping (or CLIENT_ID)
 *   GEMINI_API_KEY            — AI chat & lead analysis
 *   RESEND_API_KEY            — Email notifications (Resend)
 *   RESEND_FROM_EMAIL         — Sender address for notifications
 *   FIREBASE_PROJECT_ID       — Firebase project (or VITE_FIREBASE_PROJECT_ID)
 *   FIREBASE_CLIENT_EMAIL     — Service account email (FIREBASE_SERVICE_ACCOUNT_EMAIL)
 *   FIREBASE_PRIVATE_KEY      — Service account private key (FIREBASE_SERVICE_ACCOUNT_KEY)
 *   FIREBASE_DATABASE_ID      — Firestore database (default: "default")
 *   OWNER_EMAIL               — Business owner notification recipient
 */
import express from "express";
import dotenv from "dotenv";
import { Resend } from "resend";
import type { Request, Response, NextFunction, Express } from "express";
import { createSign } from "crypto";

if (process.env.NODE_ENV !== "production") {
  dotenv.config();
}

// ─── Gemini Model Candidates ─────────────────────────────────────────────────
const GEMINI_MODEL_CANDIDATES: Array<{ base: string; model: string; supportsJsonMode: boolean }> = [
  { base: "https://generativelanguage.googleapis.com/v1beta", model: "gemini-2.5-flash", supportsJsonMode: true },
  { base: "https://generativelanguage.googleapis.com/v1beta", model: "gemini-2.5-pro",   supportsJsonMode: true },
];

type GeminiChatPart = { role: "user" | "model"; parts: { text: string }[] };
type ClientStatus = "active" | "suspended" | "trial" | "maintenance" | "archived";

const CLIENT_ID =
  process.env.CLIENT_ID?.trim() ||
  process.env.NEXT_PUBLIC_CLIENT_ID?.trim() ||
  process.env.VITE_CLIENT_ID?.trim() ||
  "";

// ─── Startup Diagnostics ─────────────────────────────────────────────────────
function logStartupStatus() {
  const tag = "[BrushCraft API]";
  const checks = [
    { key: process.env.GEMINI_API_KEY,                    label: "GEMINI_API_KEY",                    feature: "AI chat & lead analysis" },
    { key: process.env.RESEND_API_KEY,                    label: "RESEND_API_KEY",                    feature: "Email notifications (Resend)" },
    { key: process.env.OWNER_EMAIL || process.env.BUSINESS_OWNER_EMAIL, label: "OWNER_EMAIL",       feature: "Notification recipient" },
    { key: CLIENT_ID,                                     label: "CLIENT_ID / VITE_CLIENT_ID",        feature: "Tenant scoping" },
    { key: process.env.FIREBASE_SERVICE_ACCOUNT_EMAIL || process.env.FIREBASE_CLIENT_EMAIL, label: "FIREBASE_CLIENT_EMAIL", feature: "Firestore service account" },
  ];

  console.log(`\n${tag} ─── Service Configuration Status ───`);
  let allGood = true;
  for (const { key, label, feature } of checks) {
    if (key && key.trim() !== "") {
      console.log(`  ✓  ${label.padEnd(32)} → ${feature}`);
    } else {
      console.warn(`  ✗  ${label.padEnd(32)} → ${feature} (DISABLED — add key to .env)`);
      allGood = false;
    }
  }
  if (allGood) {
    console.log(`${tag} All integrations configured.\n`);
  } else {
    console.warn(`${tag} Some features are disabled. See above for missing keys.\n`);
  }
}

// ─── Firestore REST Kill-switch ──────────────────────────────────────────────

function base64UrlEncode(data: string | Buffer): string {
  const buf = typeof data === "string" ? Buffer.from(data, "utf8") : data;
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function buildServiceAccountJWT(clientEmail: string, privateKey: string): string {
  const now     = Math.floor(Date.now() / 1000);
  const header  = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64UrlEncode(JSON.stringify({
    iss: clientEmail,
    scope: "https://www.googleapis.com/auth/datastore",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${payload}`);
  return `${header}.${payload}.${base64UrlEncode(signer.sign(privateKey))}`;
}

let accessTokenCache: { token: string; expiresAt: number } | null = null;

async function getFirestoreAccessToken(): Promise<string | null> {
  const now = Date.now();
  if (accessTokenCache && accessTokenCache.expiresAt > now) return accessTokenCache.token;

  const clientEmail =
    (process.env.FIREBASE_SERVICE_ACCOUNT_EMAIL || process.env.FIREBASE_CLIENT_EMAIL)?.trim();
  const privateKey =
    (process.env.FIREBASE_SERVICE_ACCOUNT_KEY || process.env.FIREBASE_PRIVATE_KEY)?.replace(/\\n/g, "\n");

  if (!clientEmail || !privateKey) {
    console.warn("[Kill-switch] Firebase service account not set — kill-switch disabled.");
    return null;
  }

  try {
    const jwt = buildServiceAccountJWT(clientEmail, privateKey);
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: jwt,
      }).toString(),
    });
    if (!res.ok) {
      console.error("[Kill-switch] Token exchange failed:", res.status, await res.text());
      return null;
    }
    const data = (await res.json()) as { access_token: string; expires_in: number };
    accessTokenCache = { token: data.access_token, expiresAt: now + (data.expires_in - 300) * 1000 };
    return data.access_token;
  } catch (err) {
    console.error("[Kill-switch] Failed to obtain OAuth2 access token:", err);
    return null;
  }
}

let clientStateCache: { status: ClientStatus; expiresAt: number } | null = null;

async function getClientRuntimeState(): Promise<{ status: ClientStatus }> {
  const now = Date.now();
  if (clientStateCache && clientStateCache.expiresAt > now) {
    return { status: clientStateCache.status };
  }

  const projectId =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.VITE_FIREBASE_PROJECT_ID?.trim();
  const databaseId =
    process.env.FIREBASE_DATABASE_ID?.trim() ||
    process.env.VITE_FIREBASE_DATABASE_ID?.trim() ||
    "default";

  if (!projectId || !CLIENT_ID) {
    return { status: "active" };
  }

  const token = await getFirestoreAccessToken();
  if (!token) return { status: "active" };

  try {
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}/documents/clients/${CLIENT_ID}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });

    if (res.status === 404) return { status: "active" };
    if (!res.ok) {
      console.error("[Kill-switch] Firestore read failed:", res.status);
      return { status: "active" };
    }

    const doc = (await res.json()) as {
      fields?: { status?: { stringValue?: string } };
    };

    const validStatuses: ClientStatus[] = ["active", "suspended", "trial", "maintenance", "archived"];
    const rawStatus = doc.fields?.status?.stringValue;
    const status: ClientStatus = validStatuses.includes(rawStatus as ClientStatus)
      ? (rawStatus as ClientStatus)
      : "active";

    clientStateCache = { status, expiresAt: now + 30_000 };
    return { status };
  } catch (err) {
    console.error("[Kill-switch] Error reading client status:", err);
    return { status: "active" };
  }
}

// ─── Firestore REST write helper ─────────────────────────────────────────────

async function firestoreCreateDocument(
  collectionPath: string,
  fields: Record<string, unknown>,
): Promise<boolean> {
  const projectId =
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.VITE_FIREBASE_PROJECT_ID?.trim();
  const databaseId =
    process.env.FIREBASE_DATABASE_ID?.trim() ||
    process.env.VITE_FIREBASE_DATABASE_ID?.trim() ||
    "default";

  if (!projectId) return false;

  const token = await getFirestoreAccessToken();
  if (!token) return false;

  const firestoreFields: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value === "string") {
      firestoreFields[key] = { stringValue: value };
    } else if (typeof value === "number") {
      firestoreFields[key] = Number.isInteger(value)
        ? { integerValue: String(value) }
        : { doubleValue: value };
    } else if (typeof value === "boolean") {
      firestoreFields[key] = { booleanValue: value };
    } else if (value instanceof Date) {
      firestoreFields[key] = { timestampValue: value.toISOString() };
    }
  }

  try {
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}/documents/${collectionPath}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ fields: firestoreFields }),
    });
    return res.ok;
  } catch (err) {
    console.error("[Firestore] Create document failed:", err);
    return false;
  }
}

// ─── Utilities ───────────────────────────────────────────────────────────────

function sanitizeText(input: unknown, maxLen: number): string {
  if (typeof input !== "string") return "";
  return input.trim().replace(/\s+/g, " ").slice(0, maxLen);
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function getClientIp(req: Request): string {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.length > 0) return fwd.split(",")[0].trim();
  if (Array.isArray(fwd) && fwd.length > 0) return String(fwd[0]);
  return req.socket.remoteAddress ?? "unknown";
}

// ─── Rate Limiting ───────────────────────────────────────────────────────────

const RATE_LIMIT_WINDOW_MS = Number(process.env.API_RATE_LIMIT_WINDOW_MS ?? 60_000);
const RATE_LIMIT_MAX_PER_WINDOW = Number(process.env.API_RATE_LIMIT_MAX ?? 60);
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function rateLimit(req: Request, res: Response, next: NextFunction) {
  const now = Date.now();
  const ip = getClientIp(req);
  const key = `${ip}:${req.path}`;
  const existing = rateLimitStore.get(key);
  if (!existing || existing.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return next();
  }
  if (existing.count >= RATE_LIMIT_MAX_PER_WINDOW) {
    return res.status(429).json({ error: "Too many requests. Please try again shortly." });
  }
  existing.count += 1;
  return next();
}

// ─── Security ────────────────────────────────────────────────────────────────

function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (process.env.NODE_ENV === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  }
  next();
}

function getAllowedOrigins(): Set<string> {
  const set = new Set<string>();
  if (process.env.NODE_ENV !== "production") {
    set.add("http://localhost:3000");
    set.add("http://127.0.0.1:3000");
  }
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl) set.add(appUrl.replace(/\/+$/, ""));
  for (const envKey of ["VERCEL_PROJECT_PRODUCTION_URL", "VERCEL_URL"] as const) {
    const raw = process.env[envKey]?.trim();
    if (raw) {
      const host = raw.replace(/^https?:\/\//, "").replace(/\/+$/, "");
      set.add(`https://${host}`);
    }
  }
  const extra = process.env.ALLOWED_ORIGINS?.trim();
  if (extra) {
    for (const o of extra.split(/[\s,]+/)) {
      const u = o.replace(/\/+$/, "");
      if (u) set.add(u);
    }
  }
  return set;
}

function requireTrustedOrigin(req: Request, res: Response, next: NextFunction) {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
    return next();
  }
  const origin = req.headers.origin;
  if (!origin) return next();
  const allowed = getAllowedOrigins();
  const normalizedOrigin = origin.replace(/\/+$/, "");
  if (allowed.has(normalizedOrigin)) return next();
  console.warn(`[Security] Blocked request from untrusted origin: ${normalizedOrigin}`);
  return res.status(403).json({ error: "Untrusted origin." });
}

function resolveRequestClientId(req: Request): string {
  const headerClientId = sanitizeText(req.headers["x-client-id"], 120);
  return headerClientId || CLIENT_ID;
}

function attachTenantContext(req: Request, res: Response, next: NextFunction) {
  const requestClientId = resolveRequestClientId(req);
  if (requestClientId !== CLIENT_ID) {
    return res.status(403).json({ error: "Tenant mismatch." });
  }
  res.setHeader("X-Client-Id", CLIENT_ID);
  next();
}

async function enforceClientActive(_req: Request, res: Response, next: NextFunction) {
  const { status } = await getClientRuntimeState();
  if (status === "suspended" || status === "archived") {
    return res.status(423).json({ error: `Tenant is ${status}. Service is blocked.` });
  }
  next();
}

// ─── Gemini ──────────────────────────────────────────────────────────────────

async function geminiGenerateContent(
  apiKey: string,
  opts: {
    contents: GeminiChatPart[];
    systemInstruction?: string;
    responseMimeType?: "application/json";
    temperature?: number;
  },
): Promise<string> {
  const body: Record<string, unknown> = {
    contents: opts.contents,
    generationConfig: {
      ...(opts.temperature != null ? { temperature: opts.temperature } : {}),
      ...(opts.responseMimeType ? { responseMimeType: opts.responseMimeType } : {}),
    },
  };
  if (opts.systemInstruction) {
    body.systemInstruction = { parts: [{ text: opts.systemInstruction }] };
  }

  let lastError = "No model candidates defined";
  for (const { base, model, supportsJsonMode } of GEMINI_MODEL_CANDIDATES) {
    const candidateBody = { ...body };
    if (!supportsJsonMode && opts.responseMimeType) {
      const gc = { ...(candidateBody.generationConfig as Record<string, unknown>) };
      delete gc.responseMimeType;
      candidateBody.generationConfig = gc;
    }
    const url = `${base}/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(candidateBody),
      });

      const data = (await res.json()) as {
        error?: { code?: number; message?: string };
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };

      if (!res.ok) {
        const msg = data?.error?.message ?? res.statusText;
        const code = data?.error?.code ?? res.status;
        console.warn(`[gemini] ${model} → ${code}: ${msg}`);
        lastError = msg; continue;
      }

      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text == null || text === "") {
        lastError = "Empty response from model";
        continue;
      }
      console.log(`[gemini] success with ${model}`);
      return text;
    } catch (err: unknown) {
      lastError = err instanceof Error ? err.message : String(err);
      console.warn(`[gemini] ${model} fetch error: ${lastError}`);
    }
  }
  throw new Error(`All Gemini model candidates failed. Last error: ${lastError}`);
}

// ─── Resend Email ────────────────────────────────────────────────────────────

let resendInstance: Resend | null = null;
const getResend = () => {
  if (!resendInstance && process.env.RESEND_API_KEY) {
    resendInstance = new Resend(process.env.RESEND_API_KEY);
  }
  return resendInstance;
};

async function sendContactNotification(data: {
  name: string;
  email: string;
  phone: string;
  service: string;
  message: string;
}): Promise<{ status: string }> {
  const ownerEmail = process.env.OWNER_EMAIL || process.env.BUSINESS_OWNER_EMAIL;
  const fromEmail = process.env.RESEND_FROM_EMAIL || process.env.EMAIL_FROM_ADDRESS || "onboarding@resend.dev";
  const resend = getResend();

  if (!ownerEmail) {
    console.error("[Notification] No OWNER_EMAIL configured.");
    return { status: "error" };
  }

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
      <h2 style="color: #25D366; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 24px;">New Lead — Painting Quote Request</h2>
      <div style="background: #f9fafb; padding: 16px; border-radius: 8px; margin-bottom: 20px;">
        <p><strong>Name:</strong> ${data.name}</p>
        <p><strong>Email:</strong> ${data.email}</p>
        <p><strong>Phone:</strong> ${data.phone}</p>
        <p><strong>Service:</strong> ${data.service}</p>
      </div>
      <div style="padding: 16px; border: 1px solid #e5e7eb; border-radius: 8px; white-space: pre-wrap;">
        <strong>Message:</strong><br/>
        ${data.message}
      </div>
      <p style="font-size: 12px; color: #6b7280; margin-top: 24px;">This notification was sent automatically from your website.</p>
    </div>
  `;

  if (!resend) {
    console.warn("[Notification] Resend not configured. Logging to console.");
    console.log(JSON.stringify({ to: ownerEmail, subject: `New Lead: ${data.service}`, redacted: true }));
    return { status: "logged_locally" };
  }

  try {
    const { data: resData, error } = await resend.emails.send({
      from: fromEmail,
      to: ownerEmail,
      subject: `New Lead: ${data.service} — ${data.name}`,
      html,
    });
    if (error) {
      console.error("[Notification] Resend error:", error);
      return { status: "error" };
    }
    console.log(`[Notification] Email sent: ${resData?.id}`);
    return { status: "sent" };
  } catch (err) {
    console.error("[Notification] Failed:", err);
    return { status: "failed" };
  }
}

// ─── Express Routes ──────────────────────────────────────────────────────────

function registerExpressRoutes(app: Express): void {
  if (!CLIENT_ID) {
    throw new Error(
      "Missing tenant id. Set CLIENT_ID (or VITE_CLIENT_ID) in environment variables.",
    );
  }

  app.disable("x-powered-by");
  app.use(securityHeaders);
  app.use(express.json({ limit: "32kb" }));
  app.use(requireTrustedOrigin);
  app.use("/api", rateLimit);
  app.use("/api", attachTenantContext);

  // Health check — before enforceClientActive so it always responds
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", clientId: CLIENT_ID });
  });

  app.use("/api", enforceClientActive);

  // ─── GET /api/tenant/status ────────────────────────────────────────────────
  app.get("/api/tenant/status", async (_req, res) => {
    const { status } = await getClientRuntimeState();
    res.json({
      clientId: CLIENT_ID,
      status,
      active: status === "active" || status === "trial" || status === "maintenance",
    });
  });

  // ─── POST /api/contact ─────────────────────────────────────────────────────
  app.post("/api/contact", async (req, res) => {
    try {
      const name    = sanitizeText(req.body?.name, 120);
      const email   = sanitizeText(req.body?.email, 200).toLowerCase();
      const phone   = sanitizeText(req.body?.phone, 40);
      const service = sanitizeText(req.body?.service, 160);
      const message = sanitizeText(req.body?.message, 3_000);

      if (!name || (!email && !phone)) {
        return res.status(400).json({ error: "Name and at least a phone or email are required." });
      }
      if (email && !isValidEmail(email)) {
        return res.status(400).json({ error: "Invalid email format." });
      }

      console.log(`[Contact] Received lead from ${name} (${phone || email}) — ${service}`);

      // Write lead to Firestore: leads/{clientId}/{leadId}
      const leadWritten = await firestoreCreateDocument(`leads/${CLIENT_ID}`, {
        name,
        email,
        phone,
        service,
        message,
        status: "new",
        read: false,
        clientId: CLIENT_ID,
        createdAt: new Date(),
      });

      if (!leadWritten) {
        console.warn("[Contact] Failed to write lead to Firestore (degraded mode).");
      }

      // Send email notification (fire-and-forget)
      void sendContactNotification({ name, email, phone, service, message });

      res.json({ success: true, message: "Thank you! Your message has been received." });
    } catch (error) {
      console.error("[Contact] Error:", error);
      res.status(500).json({ error: "Failed to process your request." });
    }
  });

  // ─── POST /api/ai/chat ─────────────────────────────────────────────────────
  app.post("/api/ai/chat", async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({ error: "AI features are not configured." });
    }

    const { messages, brand } = req.body ?? {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "messages must be a non-empty array." });
    }
    if (messages.length > 30) {
      return res.status(400).json({ error: "Too many messages in a single request." });
    }

    const contents: GeminiChatPart[] = [];
    for (const m of messages) {
      if (!m || (m.role !== "user" && m.role !== "model") || typeof m.text !== "string") {
        return res.status(400).json({
          error: 'Each message must include role "user" or "model" and a string text field.',
        });
      }
      if (m.text.length > 1_000) {
        return res.status(400).json({ error: "Each message must be 1000 characters or less." });
      }
      contents.push({ role: m.role, parts: [{ text: m.text }] });
    }

    const brandName = brand?.name ?? "BrushCraft Painting";
    const instruction =
      `You are the virtual assistant for ${brandName}, a professional house painting company based in Sydney, Australia. ` +
      `We do interior painting, exterior painting, commercial painting, and deck/fence staining. ` +
      `You help clients with enquiries about services, approximate pricing (always say "from $X" — never fixed), timelines, paint brands (Dulux, Taubmans), and colour advice. ` +
      `Always invite them to request a free quote via WhatsApp or our quote form. Be friendly, professional, and concise. ` +
      `Answer in the same language the customer uses.`;

    try {
      const text = await geminiGenerateContent(apiKey, {
        contents,
        systemInstruction: instruction,
        temperature: 0.7,
      });
      return res.json({ text });
    } catch (err) {
      console.error("[AI Chat] Failed:", err);
      return res.status(502).json({ error: "Chat request failed." });
    }
  });

  // ─── POST /api/ai/analyze ─────────────────────────────────────────────────
  app.post("/api/ai/analyze", async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({ error: "AI features are not configured." });
    }

    const { leads } = req.body ?? {};
    if (!Array.isArray(leads)) {
      return res.status(400).json({ error: "leads must be an array." });
    }
    if (leads.length > 200) {
      return res.status(400).json({ error: "Payload too large." });
    }

    const prompt = `You are a CRM analyst for a house painting business in Sydney, Australia.

LEADS DATA (up to 50):
${JSON.stringify(leads.slice(0, 50), null, 2)}

Provide a brief CRM analysis including:
1. Lead pipeline health (new vs contacted vs quoted vs closed)
2. Most requested services
3. Conversion opportunities
4. Recommendations for follow-up

OUTPUT FORMAT (JSON only):
{
  "summary": "1-2 sentence overall health summary",
  "topServices": ["service 1", "service 2"],
  "opportunities": ["opportunity 1", "opportunity 2"],
  "recommendations": ["recommendation 1", "recommendation 2"]
}`;

    try {
      const text = await geminiGenerateContent(apiKey, {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        responseMimeType: "application/json",
      });

      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        return res.status(502).json({ error: "The model returned invalid JSON.", raw: text });
      }
      return res.json(parsed);
    } catch (err) {
      console.error("[AI Analyze] Failed:", err);
      return res.status(502).json({ error: "AI analysis failed." });
    }
  });
}

// ─── Vercel Serverless Entrypoint ────────────────────────────────────────────
const app = express();
try {
  registerExpressRoutes(app);
  logStartupStatus();
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  app.all("*", (_req, res) => {
    res.status(503).json({
      error: "API bootstrap failed",
      message,
      hint: "Set CLIENT_ID in Vercel Project Settings → Environment Variables.",
    });
  });
}

export default function handler(req: Request, res: Response) {
  app(req, res);
}

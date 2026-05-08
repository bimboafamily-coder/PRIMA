import React from "react";
import { onAuthStateChanged, signOut, signInWithPopup, type User } from "firebase/auth";
import { auth } from "../../lib/firebase";
import { isAdminUser } from "../../lib/admin-auth";
import { createGoogleAuthProvider, firebaseAuthMessage } from "../../lib/google-auth";
import { ShieldOff, AlertCircle, Paintbrush } from "lucide-react";

type Props = {
  children: React.ReactNode;
  onExit: () => void;
};

function AuthLoading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-orange-400 border-t-transparent" />
      <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
        Verifying access...
      </p>
    </div>
  );
}

function readFirebaseCode(err: unknown): string {
  if (err && typeof err === "object" && "code" in err && typeof (err as { code: unknown }).code === "string") {
    return (err as { code: string }).code;
  }
  return "";
}

function AdminLoginPanel({ onExit }: { onExit: () => void }) {
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleLogin = async () => {
    const provider = createGoogleAuthProvider();
    setBusy(true);
    setError(null);
    try {
      await signInWithPopup(auth, provider);
    } catch (err: unknown) {
      const code = readFirebaseCode(err);
      if (code === "auth/popup-closed-by-user") {
        setError(firebaseAuthMessage(code));
        return;
      }
      console.error("[AdminLogin] Sign-in failed:", err);
      setError(firebaseAuthMessage(code || "unknown"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6">
      <div className="mb-8 flex h-20 w-20 items-center justify-center rounded-2xl bg-orange-400 shadow-2xl shadow-orange-400/20">
        <Paintbrush className="text-white" size={40} />
      </div>

      <h2 className="mb-2 text-3xl font-black uppercase tracking-tighter text-slate-900">
        Admin Panel
      </h2>
      <p className="mb-8 text-xs font-bold uppercase tracking-[0.4em] text-slate-400">
        Authorised personnel only
      </p>

      {error && (
        <div className="mb-6 max-w-md space-y-2 text-left">
          <p className="text-sm leading-relaxed text-red-500">{error}</p>
        </div>
      )}

      <button
        type="button"
        disabled={busy}
        onClick={() => void handleLogin()}
        className="flex w-full max-w-sm items-center justify-center gap-4 rounded-2xl bg-white px-10 py-5 font-black uppercase tracking-widest text-slate-900 shadow-xl transition-all active:scale-[0.98] disabled:opacity-60"
      >
        <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-slate-100">
          <img src="https://www.google.com/favicon.ico" className="h-3 w-3 grayscale" alt="" />
        </div>
        <span className="text-[11px]">{busy ? "Signing in..." : "Sign in with Google"}</span>
      </button>

      <button
        type="button"
        onClick={onExit}
        className="mt-12 text-[10px] font-black uppercase tracking-[0.4em] text-slate-400 transition-colors hover:text-slate-900"
      >
        Return to site
      </button>
    </div>
  );
}

function UnauthorizedAdmin({ email, onSignOut }: { email?: string | null; onSignOut: () => void }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 py-12 text-center">
      <div className="max-w-md space-y-8">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border border-red-500/25 bg-red-500/10">
          <ShieldOff className="text-red-500" size={40} strokeWidth={1.5} />
        </div>
        <div className="space-y-3">
          <h1 className="text-2xl font-black uppercase tracking-tight text-slate-900 md:text-3xl">
            Access Denied
          </h1>
          <p className="text-sm leading-relaxed text-slate-500">
            Your account does not have admin access. Contact the site owner if you believe this is an error.
          </p>
          {email && (
            <p className="font-mono text-xs text-slate-400">
              Signed in as <span className="text-slate-900">{email}</span>
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => void onSignOut()}
          className="w-full rounded-2xl bg-slate-900 px-8 py-4 text-sm font-black uppercase tracking-widest text-white shadow-lg transition-all hover:bg-orange-500"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

export function ProtectedRoute({ children, onExit }: Props) {
  const [user, setUser] = React.useState<User | null>(() => auth?.currentUser ?? null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, []);

  const handleSignOut = async () => {
    if (auth) await signOut(auth);
    onExit();
  };

  if (loading) return <AuthLoading />;
  if (!auth) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6">
        <AlertCircle className="mb-4 text-red-500" size={48} />
        <h2 className="mb-2 text-xl font-bold text-slate-900">Firebase Not Configured</h2>
        <p className="mb-6 text-sm text-slate-500">
          Replace <code className="rounded bg-slate-100 px-2 py-0.5">firebase-applet-config.json</code> with your Firebase config.
        </p>
        <button onClick={onExit} className="text-xs font-bold uppercase tracking-widest text-orange-500 hover:text-orange-700">
          Return to site
        </button>
      </div>
    );
  }
  if (!user) return <AdminLoginPanel onExit={onExit} />;
  if (!isAdminUser(user)) return <UnauthorizedAdmin email={user.email} onSignOut={handleSignOut} />;

  return <>{children}</>;
}

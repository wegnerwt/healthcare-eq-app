"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { claimSubmissionsForCurrentUser } from "../../lib/claimSubmissions";

const BRAND = {
  navy: "#0B1F3B",
  teal: "#1FB6B8",
  tealDark: "#0E7C86",
  gold: "#D4A63A",
  goldLight: "#F2C94C",
  bg: "#F8FAFC",
  text: "#1A1A1A",
  border: "#E6EEF5",
  muted: "#6B7280",
};

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [authUser, setAuthUser] = useState(null);
  const [claiming, setClaiming] = useState(false);
  const [claimedCount, setClaimedCount] = useState(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setAuthUser(data?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      setAuthUser(session?.user ?? null);
      if (event === "SIGNED_IN" && session?.user) {
        setClaiming(true);
        const count = await claimSubmissionsForCurrentUser();
        setClaimedCount(count);
        setClaiming(false);
      }
    });

    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const sendMagicLink = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("sending");
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: typeof window !== "undefined" ? window.location.origin + "/login" : undefined,
      },
    });
    setStatus(error ? "error" : "sent");
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setAuthUser(null);
    setClaimedCount(null);
  };

  return (
    <main
      className="flex min-h-screen items-center justify-center px-6 py-16"
      style={{
        background: `radial-gradient(circle at top right, rgba(31,182,184,0.10), transparent 28%), linear-gradient(180deg, ${BRAND.bg} 0%, #eef7f8 100%)`,
        color: BRAND.text,
      }}
    >
      <div
        className="w-full max-w-md rounded-[32px] bg-white p-8 shadow-[0_16px_42px_rgba(11,31,59,0.10)]"
        style={{ border: `1px solid ${BRAND.border}` }}
      >
        <p
          className="mb-4 inline-block rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.22em]"
          style={{ backgroundColor: "rgba(31,182,184,0.10)", color: BRAND.tealDark }}
        >
          HCITEQ™ Account
        </p>

        {authUser ? (
          <div>
            <h1 className="text-2xl font-semibold" style={{ color: BRAND.navy }}>
              You're signed in
            </h1>
            <p className="mt-2 text-sm" style={{ color: BRAND.muted }}>
              Signed in as <strong>{authUser.email}</strong>.
            </p>

            {claiming && (
              <p className="mt-4 text-sm" style={{ color: BRAND.tealDark }}>
                Linking any past results to your account...
              </p>
            )}
            {!claiming && claimedCount !== null && (
              <p className="mt-4 text-sm" style={{ color: BRAND.tealDark }}>
                {claimedCount > 0
                  ? `Linked ${claimedCount} past ${claimedCount === 1 ? "result" : "results"} to your account and updated your training profile.`
                  : "No unclaimed past results found for this email."}
              </p>
            )}

            <button
              onClick={signOut}
              className="mt-7 w-full rounded-2xl px-6 py-3 text-sm font-semibold transition"
              style={{ border: `1px solid ${BRAND.border}`, color: BRAND.navy, backgroundColor: "#fff" }}
            >
              Sign out
            </button>
          </div>
        ) : (
          <div>
            <h1 className="text-2xl font-semibold" style={{ color: BRAND.navy }}>
              Sign in
            </h1>
            <p className="mt-2 text-sm leading-6" style={{ color: BRAND.muted }}>
              Enter the email you used when completing an assessment. We'll send a secure
              sign-in link — no password needed. If you've taken an assessment before, your
              past results and training profile will be linked to your account automatically.
            </p>
            <form onSubmit={sendMagicLink} className="mt-6 space-y-3">
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-2xl px-4 py-3 text-sm outline-none transition"
                style={{ border: `1px solid ${BRAND.border}`, backgroundColor: "#fff" }}
              />
              <button
                type="submit"
                disabled={status === "sending"}
                className="w-full rounded-2xl px-6 py-3.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                style={{
                  background: `linear-gradient(135deg, ${BRAND.gold} 0%, ${BRAND.goldLight} 100%)`,
                }}
              >
                {status === "sending" ? "Sending..." : "Send magic link"}
              </button>
            </form>
            {status === "sent" && (
              <p className="mt-4 text-sm" style={{ color: BRAND.tealDark }}>
                Check your inbox for a sign-in link.
              </p>
            )}
            {status === "error" && (
              <p className="mt-4 text-sm text-red-600">
                Something went wrong sending the link. Please try again.
              </p>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { getDashboardData } from "../../lib/getDashboardData";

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

function scoreColor(score) {
  if (score === null || score === undefined) return BRAND.muted;
  if (score >= 70) return BRAND.tealDark;
  if (score >= 50) return BRAND.gold;
  return "#C0392B";
}

function statusLabel(status) {
  switch (status) {
    case "completed":
      return "Completed";
    case "in_progress":
      return "In progress";
    default:
      return "Assigned";
  }
}

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function assessmentHref(slug) {
  return slug === "F-01" ? "/" : `/assessment/${slug}`;
}

export default function DashboardPage() {
  const [authUser, setAuthUser] = useState(undefined); // undefined = loading, null = signed out
  const [modules, setModules] = useState([]);
  const [results, setResults] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [expandedSlug, setExpandedSlug] = useState(null);

  useEffect(() => {
    let isMounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (isMounted) setAuthUser(data?.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthUser(session?.user ?? null);
    });
    return () => {
      isMounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!authUser?.id) return;
    let isMounted = true;
    setLoadingData(true);
    getDashboardData(authUser.id).then(({ modules, results }) => {
      if (!isMounted) return;
      setModules(modules);
      setResults(results);
      setLoadingData(false);
    });
    return () => {
      isMounted = false;
    };
  }, [authUser?.id]);

  const weakCount = modules.filter((m) => (m.latest_score ?? 100) < 70).length;

  return (
    <main
      className="min-h-screen px-6 py-14"
      style={{
        background: `radial-gradient(circle at top right, rgba(31,182,184,0.10), transparent 28%), linear-gradient(180deg, ${BRAND.bg} 0%, #eef7f8 100%)`,
        color: BRAND.text,
      }}
    >
      <div className="mx-auto max-w-3xl">
        <p
          className="mb-3 inline-block rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.22em]"
          style={{ backgroundColor: "rgba(31,182,184,0.10)", color: BRAND.tealDark }}
        >
          HCITEQ™ Dashboard
        </p>
        <h1 className="text-3xl font-semibold" style={{ color: BRAND.navy }}>
          Your training profile
        </h1>

        {authUser === undefined && (
          <p className="mt-6 text-sm" style={{ color: BRAND.muted }}>
            Loading...
          </p>
        )}

        {authUser === null && (
          <div
            className="mt-8 rounded-[28px] bg-white p-8"
            style={{ border: `1px solid ${BRAND.border}` }}
          >
            <p className="text-sm leading-6" style={{ color: BRAND.muted }}>
              Sign in to see the training modules built from your assessment results.
            </p>
            <Link
              href="/login"
              className="mt-5 inline-block rounded-2xl px-6 py-3 text-sm font-semibold text-white transition hover:opacity-95"
              style={{ background: `linear-gradient(135deg, ${BRAND.gold} 0%, ${BRAND.goldLight} 100%)` }}
            >
              Go to sign in
            </Link>
          </div>
        )}

        {authUser && (
          <>
            <p className="mt-2 text-sm" style={{ color: BRAND.muted }}>
              Signed in as <strong>{authUser.email}</strong>
            </p>

            {loadingData && (
              <p className="mt-8 text-sm" style={{ color: BRAND.muted }}>
                Loading your profile...
              </p>
            )}

            {!loadingData && (
              <>
                {/* Training modules */}
                <section className="mt-8">
                  <div className="flex items-baseline justify-between">
                    <h2 className="text-lg font-semibold" style={{ color: BRAND.navy }}>
                      Training modules
                    </h2>
                    {modules.length > 0 && (
                      <span className="text-xs" style={{ color: BRAND.muted }}>
                        {weakCount} of {modules.length} need attention
                      </span>
                    )}
                  </div>

                  {modules.length === 0 ? (
                    <div
                      className="mt-4 rounded-[24px] bg-white p-6 text-sm"
                      style={{ border: `1px solid ${BRAND.border}`, color: BRAND.muted }}
                    >
                      No training modules yet. Complete an assessment to build your profile —
                      any domain scoring below 70% adds a module here.
                    </div>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {modules.map((m) => {
                        const content = m.training_modules;
                        const isOpen = expandedSlug === m.module_slug;
                        return (
                          <div
                            key={m.id}
                            className="rounded-[24px] bg-white p-5"
                            style={{ border: `1px solid ${BRAND.border}` }}
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <p className="text-sm font-semibold" style={{ color: BRAND.navy }}>
                                  {content?.title ?? m.module_slug}
                                </p>
                                <p className="mt-1 text-xs" style={{ color: BRAND.muted }}>
                                  {statusLabel(m.status)} · reinforced {m.reinforcement_count}{" "}
                                  {m.reinforcement_count === 1 ? "time" : "times"} · last{" "}
                                  {formatDate(m.last_reinforced_at)}
                                </p>
                              </div>
                              <div
                                className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold"
                                style={{
                                  color: scoreColor(m.latest_score),
                                  backgroundColor: "rgba(0,0,0,0.03)",
                                }}
                              >
                                {m.latest_score ?? "—"}%
                              </div>
                            </div>

                            {content && (
                              <button
                                onClick={() => setExpandedSlug(isOpen ? null : m.module_slug)}
                                className="mt-3 text-xs font-medium underline"
                                style={{ color: BRAND.tealDark }}
                              >
                                {isOpen ? "Hide recommended actions" : "Show recommended actions"}
                              </button>
                            )}

                            {isOpen && content && (
                              <div className="mt-3 space-y-2 text-sm leading-6" style={{ color: BRAND.text }}>
                                <p>
                                  <strong>Issue: </strong>
                                  {content.issue}
                                </p>
                                <p>
                                  <strong>Impact: </strong>
                                  {content.impact}
                                </p>
                                {Array.isArray(content.actions) && content.actions.length > 0 && (
                                  <div>
                                    <strong>Recommended actions:</strong>
                                    <ul className="mt-1 list-disc space-y-1 pl-5">
                                      {content.actions.map((action, i) => (
                                        <li key={i}>{action}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Assessment history */}
                <section className="mt-10">
                  <h2 className="text-lg font-semibold" style={{ color: BRAND.navy }}>
                    Assessment history
                  </h2>

                  {results.length === 0 ? (
                    <div
                      className="mt-4 rounded-[24px] bg-white p-6 text-sm"
                      style={{ border: `1px solid ${BRAND.border}`, color: BRAND.muted }}
                    >
                      No assessments linked to your account yet.
                    </div>
                  ) : (
                    <div
                      className="mt-4 overflow-hidden rounded-[24px] bg-white"
                      style={{ border: `1px solid ${BRAND.border}` }}
                    >
                      {results.map((r, i) => (
                        <Link
                          key={r.id}
                          href={assessmentHref(r.assessment_id)}
                          className="flex items-center justify-between gap-4 px-5 py-4 text-sm transition hover:bg-black/[0.02]"
                          style={{
                            borderTop: i === 0 ? "none" : `1px solid ${BRAND.border}`,
                          }}
                        >
                          <div>
                            <p className="font-medium" style={{ color: BRAND.navy }}>
                              {r.assessments?.title ?? r.assessment_id}
                            </p>
                            <p className="mt-0.5 text-xs" style={{ color: BRAND.muted }}>
                              {formatDate(r.created_at)} · {r.maturity ?? "—"}
                            </p>
                          </div>
                          <div
                            className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold"
                            style={{
                              color: scoreColor(r.overall_score),
                              backgroundColor: "rgba(0,0,0,0.03)",
                            }}
                          >
                            {r.overall_score ?? "—"}%
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}

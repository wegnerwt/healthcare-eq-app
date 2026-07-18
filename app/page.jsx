"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import { getAssessmentBySlug } from "../lib/getAssessment";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";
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
const ASSESSMENT_SLUG = "F-01";
const likert = [
  { value: 1, label: "Strongly Disagree" },
  { value: 2, label: "Disagree" },
  { value: 3, label: "Neutral" },
  { value: 4, label: "Agree" },
  { value: 5, label: "Strongly Agree" },
];
function adjustedAnswer(question, value) {
  if (value === undefined || value === null) return null;
  return question.reverse ? 6 - Number(value) : Number(value);
}
function toPercent(scoreOutOfFive) {
  return Math.round((scoreOutOfFive / 5) * 100);
}
function getMaturity(score100) {
  if (score100 >= 85) return "High Readiness";
  if (score100 >= 70) return "Moderate Readiness";
  if (score100 >= 50) return "Emerging Execution Risk";
  return "High Transformation Friction";
}
function getScoreMessage(score100) {
  if (score100 >= 85) {
    return "Your organization shows strong execution readiness, with leadership behaviors and operating conditions that can support transformation under pressure.";
  }
  if (score100 >= 70) {
    return "Your organization shows meaningful strengths, but selected gaps may slow execution when complexity, resistance, or uncertainty increases.";
  }
  if (score100 >= 50) {
    return "Execution risk is emerging. Alignment, trust, decision quality, or governance conditions may be affecting momentum and transformation outcomes.";
  }
  return "Your organization may be experiencing significant transformation friction. Execution may stall when pressure increases, ownership is unclear, or risks are not surfaced early.";
}
function getSectionRecommendation(title, score100) {
  const strong = score100 >= 70;
  const recommendations = {
    "Leadership Alignment": {
      issue: "Leadership alignment may be inconsistent across priorities, sponsorship, or tradeoff decisions.",
      impact:
        "When leaders are not visibly aligned, teams can interpret priorities differently and delay action while waiting for clearer direction.",
      actions: [
        "Clarify executive sponsorship for each major initiative.",
        "Define decision rights before work enters execution.",
        "Use consistent leadership messaging around priorities and tradeoffs.",
      ],
    },
    "Psychological Safety": {
      issue: "Teams may not feel fully safe surfacing risks, concerns, or dissent early.",
      impact:
        "When concerns are withheld, risks become visible later in the process, often after delays, rework, or operational disruption have already begun.",
      actions: [
        "Train leaders to respond constructively to bad news.",
        "Treat silence as a signal to explore, not as agreement.",
        "Create safe escalation paths for early risk visibility.",
      ],
    },
    "Execution Readiness": {
      issue: "Execution readiness may not be strong enough to sustain momentum once work becomes complex.",
      impact:
        "Projects may appear prepared but still lose momentum when dependencies, ownership, or operating conditions are not actively managed.",
      actions: [
        "Define what ready to execute means before launch.",
        "Track decision speed and dependency resolution alongside project milestones.",
        "Escalate stalled execution when no new information is being added.",
      ],
    },
    "Innovation Readiness": {
      issue: "Innovation readiness may be limited, causing modernization, automation, or AI-enabled efforts to remain in pilot mode rather than scaling into operational value.",
      impact:
        "Promising technology initiatives can lose momentum when leaders wait for certainty, avoid risk, or fail to define scale criteria.",
      actions: [
        "Set clear scale, adjust, or stop criteria for pilots.",
        "Create governance designed for learning, not just approval.",
        "Protect responsible experimentation from blame when outcomes are uncertain.",
      ],
    },
    "Decision Quality": {
      issue: "Decision quality may be weakened by unclear ownership, slow escalation, or governance forums that do not create enough clarity.",
      impact:
        "When governance expands without clarifying accountability, execution can slow while teams wait for approval, direction, or risk ownership.",
      actions: [
        "Assign one accountable owner for major decisions.",
        "Shift governance conversations from status reporting to decisions and risks.",
        "Clarify escalation thresholds and expected response times.",
      ],
    },
    "Organizational Trust": {
      issue: "Trust may weaken under pressure, causing hesitation, second-guessing, or over-escalation.",
      impact:
        "When teams do not trust plans, leaders, or delegated authority, execution slows at the exact moment speed and clarity matter most.",
      actions: [
        "Reinforce delegated authority after decisions are made.",
        "Model visible leadership support during difficult execution.",
        "Review moments where fear, blame, or uncertainty weakened confidence.",
      ],
    },
  };
  if (strong) {
    return {
      issue: "This domain appears relatively strong.",
      impact:
        "This strength can help stabilize execution when other domains experience pressure.",
      actions: [
        "Document the behaviors and practices that are working.",
        "Use this domain to support weaker areas of the assessment.",
        "Reassess periodically to ensure the strength holds under pressure.",
      ],
    };
  }
  return recommendations[title];
}
function getExecutiveSummary(sectionScores, overall100) {
  const sorted = [...sectionScores].sort((a, b) => a.score100 - b.score100);
  const lowest = sorted[0];
  const secondLowest = sorted[1];
  const highest = [...sectionScores].sort((a, b) => b.score100 - a.score100)[0];
  return `The HCITEQ™ Executive Readiness Assessment indicates ${getMaturity(overall100).toLowerCase()}. The greatest opportunities exist within ${lowest.title}${secondLowest ? ` and ${secondLowest.title}` : ""}, while the strongest measured condition is ${highest.title}. Organizations with this profile typically benefit from focused work on the operating conditions that influence leadership alignment, decision clarity, trust, risk visibility, and sustained execution momentum.`;
}
function SectionStepper({ sections, currentSection }) {
  return (
    <div className="hidden lg:block">
      <div
        className="sticky top-8 rounded-[24px] p-5"
        style={{
          border: `1px solid ${BRAND.border}`,
          background: "#fff",
          boxShadow: "0 12px 32px rgba(11,31,59,0.08)",
        }}
      >
        <p
          className="mb-4 text-xs font-semibold uppercase tracking-[0.2em]"
          style={{ color: BRAND.tealDark }}
        >
          Assessment Map
        </p>
        <div className="space-y-3">
          {sections.map((section, index) => {
            const active = index === currentSection;
            const complete = index < currentSection;
            return (
              <div
                key={section.id ?? section.title}
                className="rounded-2xl p-3"
                style={{
                  border: `1px solid ${
                    active ? BRAND.teal : complete ? "rgba(212,166,58,0.35)" : BRAND.border
                  }`,
                  background: active
                    ? "rgba(31,182,184,0.08)"
                    : complete
                    ? "rgba(212,166,58,0.08)"
                    : "#fff",
                }}
              >
                <div className="flex items-start gap-3">
                  <div
                    className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                    style={{
                      background: active
                        ? BRAND.teal
                        : complete
                        ? BRAND.gold
                        : "rgba(11,31,59,0.08)",
                      color: active || complete ? "#fff" : BRAND.navy,
                    }}
                  >
                    {index + 1}
                  </div>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: BRAND.navy }}>
                      {section.title}
                    </p>
                    <p className="mt-1 text-xs" style={{ color: BRAND.muted }}>
                      {section.questions.length} questions
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
export default function SurveyPage() {
  const [assessment, setAssessment] = useState(null);
  const [loadingAssessment, setLoadingAssessment] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [started, setStarted] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [organization, setOrganization] = useState("");
  const [role, setRole] = useState("");
  const [currentSection, setCurrentSection] = useState(0);
  const [answers, setAnswers] = useState({});

  // Optional account layer: a signed-in user's submissions attach to their
  // account (user_id) in addition to the name/email typed into the form.
  const [authUser, setAuthUser] = useState(null);
  const [showSignIn, setShowSignIn] = useState(false);
  const [magicLinkEmail, setMagicLinkEmail] = useState("");
  const [magicLinkStatus, setMagicLinkStatus] = useState("idle"); // idle | sending | sent | error

  useEffect(() => {
    let isMounted = true;
    getAssessmentBySlug(ASSESSMENT_SLUG)
      .then((data) => {
        if (isMounted) {
          setAssessment(data);
          setLoadingAssessment(false);
        }
      })
      .catch((err) => {
        console.error("Failed to load assessment:", err);
        if (isMounted) {
          setLoadError(err.message);
          setLoadingAssessment(false);
        }
      });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setAuthUser(data?.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthUser(session?.user ?? null);
      if (session?.user?.email) {
        setEmail((prev) => prev || session.user.email);
      }
    });
    return () => {
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const sections = assessment?.sections ?? [];

  const allQuestions = useMemo(
    () => sections.flatMap((section) => section.questions),
    [sections]
  );
  const totalQuestions = allQuestions.length;
  const answeredCount = useMemo(
    () => Object.values(answers).filter((v) => v !== undefined && v !== null).length,
    [answers]
  );
  const progressPercent = totalQuestions
    ? Math.round((answeredCount / totalQuestions) * 100)
    : 0;
  const currentQuestions = sections[currentSection]?.questions ?? [];
  const currentSectionComplete =
    currentQuestions.length > 0 &&
    currentQuestions.every((q) => answers[q.id] !== undefined);
  const canStart =
    !loadingAssessment && !loadError && (isAnonymous || email.trim().length > 3);
  const questionsBeforeCurrentSection = sections
    .slice(0, currentSection)
    .reduce((sum, section) => sum + section.questions.length, 0);

  const handleAnswer = (questionId, value) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }));
  };

  const sendMagicLink = async () => {
    if (!magicLinkEmail.trim()) return;
    setMagicLinkStatus("sending");
    const { error } = await supabase.auth.signInWithOtp({
      email: magicLinkEmail.trim(),
      options: {
        emailRedirectTo:
          typeof window !== "undefined" ? window.location.origin : undefined,
      },
    });
    setMagicLinkStatus(error ? "error" : "sent");
  };

const nextSection = async () => {
  if (currentSection < sections.length - 1) {
    setCurrentSection((prev) => prev + 1);
    setTimeout(() => {
  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
}, 50);
  } else {
    const { data: userData } = await supabase.auth.getUser();
    // Note: no .select() here on purpose. assessment_results has an
    // INSERT-only RLS policy (no SELECT policy, to keep submitted PII
    // unreadable via the public API) — requesting the row back with
    // .select() forces Postgres to also check it against SELECT policies
    // for the RETURNING clause, which fails with no policy and raises
    // "new row violates row-level security policy" even though the
    // insert itself is allowed.
    const { error } = await supabase.from("assessment_results").insert([
      {
        assessment_id: assessment?.slug ?? ASSESSMENT_SLUG,
        user_id: userData?.user?.id ?? null,
        name,
        email,
        organization,
        role,
        overall_score: overallScore,
        maturity: getMaturity(overallScore),
        answers,
        section_scores: sectionScores,
      },
    ]);
    if (error) {
      console.error("Supabase save error:", error);
    } else {
      console.log("Saved to Supabase");
    }
    await fetch("/api/send-results", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        email,
        organization,
        role,
        overallScore,
        maturity: getMaturity(overallScore),
        sectionScores,
        executiveSummary: getExecutiveSummary(
          sectionScores,
          overallScore
        ),
      }),
    });console.log("Email sent successfully");
    setCompleted(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
};
  const prevSection = () => {
    if (currentSection > 0) {
      setCurrentSection((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };
const sectionScores = useMemo(() => {
  return sections.map((section) => {
    const values = section.questions
      .map((q) => adjustedAnswer(q, answers[q.id]))
      .filter((v) => v !== undefined && v !== null)
      .map(Number);
    const average = values.length
      ? values.reduce((sum, val) => sum + val, 0) / values.length
      : 0;
    const score100 = toPercent(average);
    return {
      title: section.title,
      scoreOutOfFive: average,
      score100,
      maturity: getMaturity(score100),
    };
  });
}, [sections, answers]);
  const overallScore = useMemo(() => {
  const adjustedValues = allQuestions
    .map((q) => adjustedAnswer(q, answers[q.id]))
    .filter((v) => v !== undefined && v !== null)
    .map(Number);
  if (!adjustedValues.length) return 0;
  const average =
    adjustedValues.reduce((sum, val) => sum + val, 0) / adjustedValues.length;
  return toPercent(average);
}, [answers, allQuestions]);
  const sectionRecommendations = useMemo(() => {
    if (!completed) return [];
    return sectionScores.map((section) => ({
      ...section,
      recommendation: getSectionRecommendation(section.title, section.score100),
    }));
  }, [completed, sectionScores]);
  if (!started) {
    return (
      <main
        className="min-h-screen px-6 py-10"
        style={{
          background: `radial-gradient(circle at top right, rgba(31,182,184,0.10), transparent 28%), linear-gradient(180deg, ${BRAND.bg} 0%, #eef7f8 100%)`,
          color: BRAND.text,
        }}
      >
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <div
              className="relative overflow-hidden rounded-[32px] p-8 sm:p-10"
              style={{
                background: `linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.tealDark} 55%, ${BRAND.teal} 100%)`,
                boxShadow: "0 18px 50px rgba(11,31,59,0.18)",
              }}
            >
              <p
                className="mb-4 inline-block rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.22em]"
                style={{ backgroundColor: "rgba(242,201,76,0.16)", color: BRAND.goldLight }}
              >
                Healthcare IT EQ Assessment
              </p>
              <div className="pointer-events-none absolute right-8 top-8 hidden h-52 w-52 rounded-full border border-white/15 opacity-40 sm:block" />
              <div className="pointer-events-none absolute right-20 top-20 hidden h-28 w-28 rounded-full border border-white/20 opacity-40 sm:block" />
              <div className="pointer-events-none absolute bottom-10 right-10 hidden h-32 w-32 rounded-full border border-white/10 opacity-30 sm:block" />
              <h1 className="relative max-w-3xl text-4xl font-bold leading-tight text-white sm:text-[46px]">
                Measure the conditions that determine execution readiness.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-white/90">
                This executive diagnostic evaluates the leadership, trust, governance,
                execution, psychological safety, and innovation conditions that influence
                transformation success.
              </p>
              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                {[
                  ["HCITEQ™", "Aligned to the Healthcare IT EQ Model"],
                  ["36 questions", "Structured around execution readiness"],
                  ["Immediate profile", "Score, dashboard, and leadership priorities"],
                ].map(([title, text]) => (
                  <div
                    key={title}
                    className="rounded-[22px] p-4"
                    style={{
                      border: "1px solid rgba(255,255,255,0.14)",
                      backgroundColor: "rgba(255,255,255,0.08)",
                    }}
                  >
                    <p className="font-semibold text-white">{title}</p>
                    <p className="mt-1 text-sm text-white/80">{text}</p>
                  </div>
                ))}
              </div>
            </div>
            <div
              className="rounded-[32px] bg-white p-8 shadow-[0_16px_42px_rgba(11,31,59,0.10)]"
              style={{ border: `1px solid ${BRAND.border}` }}
            >
              <h2 className="text-2xl font-semibold" style={{ color: BRAND.navy }}>
                Before You Begin
              </h2>
              <p className="mt-2 text-sm leading-6" style={{ color: BRAND.muted }}>
                Choose how you would like to complete your assessment. You may continue privately or provide your information to receive follow-up HCITEQ™ insights and resources.
              </p>
              <div className="mt-8 space-y-4">
                <label
                  className="flex cursor-pointer items-start gap-3 rounded-[22px] p-4 transition"
                  style={{
                    border: `1px solid ${isAnonymous ? BRAND.teal : BRAND.border}`,
                    backgroundColor: isAnonymous ? "rgba(31,182,184,0.08)" : "#fff",
                  }}
                >
                  <input
                    type="radio"
                    name="identity"
                    checked={isAnonymous}
                    onChange={() => setIsAnonymous(true)}
                    style={{ accentColor: BRAND.teal, marginTop: 4 }}
                  />
                  <div>
                    <p className="font-semibold" style={{ color: BRAND.navy }}>
                      Continue anonymously
                    </p>
                    <p className="mt-1 text-sm" style={{ color: BRAND.muted }}>
                      Ideal for personal benchmarking or evaluating your organization privately.
                    </p>
                  </div>
                </label>
                <label
                  className="flex cursor-pointer items-start gap-3 rounded-[22px] p-4 transition"
                  style={{
                    border: `1px solid ${!isAnonymous ? BRAND.teal : BRAND.border}`,
                    backgroundColor: !isAnonymous ? "rgba(31,182,184,0.08)" : "#fff",
                  }}
                >
                  <input
                    type="radio"
                    name="identity"
                    checked={!isAnonymous}
                    onChange={() => setIsAnonymous(false)}
                    style={{ accentColor: BRAND.teal, marginTop: 4 }}
                  />
                  <div>
                    <p className="font-semibold" style={{ color: BRAND.navy }}>
                      Receive your Executive Readiness Report
                    </p>
                    <p className="mt-1 text-sm" style={{ color: BRAND.muted }}>
                      Provide your information to receive a personalized Executive Readiness Summary and future HCITEQ™ insights and resources.
                    </p>
                  </div>
                </label>
              </div>
              {!isAnonymous && (
                <div className="mt-5 grid gap-3">
                  {[
                    ["Name", name, setName, "Your name"],
                    ["Email address", email, setEmail, "name@example.com"],
                    ["Organization", organization, setOrganization, "Organization name"],
                    ["Role", role, setRole, "CIO, Director, VP, Program Leader..."],
                  ].map(([label, value, setter, placeholder]) => (
                    <div key={label}>
                      <label className="mb-2 block text-sm font-medium" style={{ color: BRAND.navy }}>
                        {label}
                      </label>
                      <input
                        type={label === "Email address" ? "email" : "text"}
                        placeholder={placeholder}
                        value={value}
                        onChange={(e) => setter(e.target.value)}
                        className="w-full rounded-2xl px-4 py-3 text-sm outline-none transition"
                        style={{ border: `1px solid ${BRAND.border}`, backgroundColor: "#fff" }}
                      />
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-5 rounded-[22px] p-4" style={{ border: `1px solid ${BRAND.border}` }}>
                {authUser ? (
                  <p className="text-sm" style={{ color: BRAND.navy }}>
                    Signed in as <strong>{authUser.email}</strong> — your results will be saved to your account.
                  </p>
                ) : showSignIn ? (
                  <div>
                    <p className="text-sm font-medium" style={{ color: BRAND.navy }}>
                      Sign in to save results to your account
                    </p>
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="email"
                        placeholder="name@example.com"
                        value={magicLinkEmail}
                        onChange={(e) => setMagicLinkEmail(e.target.value)}
                        className="w-full rounded-2xl px-4 py-2.5 text-sm outline-none transition"
                        style={{ border: `1px solid ${BRAND.border}` }}
                      />
                      <button
                        onClick={sendMagicLink}
                        disabled={magicLinkStatus === "sending"}
                        className="whitespace-nowrap rounded-2xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50"
                        style={{ background: BRAND.tealDark }}
                      >
                        {magicLinkStatus === "sending" ? "Sending..." : "Send magic link"}
                      </button>
                    </div>
                    {magicLinkStatus === "sent" && (
                      <p className="mt-2 text-xs" style={{ color: BRAND.tealDark }}>
                        Check your inbox for a sign-in link.
                      </p>
                    )}
                    {magicLinkStatus === "error" && (
                      <p className="mt-2 text-xs text-red-600">
                        Something went wrong sending the link. Please try again.
                      </p>
                    )}
                  </div>
                ) : (
                  <button
                    onClick={() => setShowSignIn(true)}
                    className="text-sm font-medium underline"
                    style={{ color: BRAND.tealDark }}
                  >
                    Already have an account? Sign in to save your results.
                  </button>
                )}
              </div>
              <div
                className="mt-6 rounded-[22px] p-5"
                style={{
                  background:
                    "linear-gradient(135deg, rgba(212,166,58,0.08) 0%, rgba(31,182,184,0.06) 100%)",
                  border: "1px solid rgba(212,166,58,0.18)",
                }}
              >
                <p className="text-sm font-semibold" style={{ color: BRAND.navy }}>
                  Response Scale
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-5">
                  {likert.map((item) => (
                    <div
                      key={item.value}
                      className="rounded-xl px-3 py-3 text-center text-xs"
                      style={{ backgroundColor: "#fff", border: `1px solid ${BRAND.border}` }}
                    >
                      <div className="font-bold" style={{ color: BRAND.navy }}>
                        {item.value}
                      </div>
                      <div style={{ color: BRAND.muted }}>{item.label}</div>
                    </div>
                  ))}
                </div>
              </div>
              <p className="mt-4 text-center text-xs" style={{ color: BRAND.muted }}>
                {loadingAssessment
                  ? "Loading assessment..."
                  : loadError
                  ? "This assessment is temporarily unavailable."
                  : "10–12 minutes • Executive Readiness Score • Confidential assessment"}
              </p>
              <button
  		onClick={() => setStarted(true)}
  		disabled={!canStart}
  		className="mt-7 w-full rounded-2xl px-6 py-5 text-base font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
  		style={{
    		background: `linear-gradient(135deg, ${BRAND.gold} 0%, ${BRAND.goldLight} 100%)`,
    		boxShadow: "0 0 24px rgba(212,166,58,0.28)",
 		 }}
		>
  		{loadingAssessment ? "Loading..." : "Start Assessment"}
		</button>
            </div>
          </div>
        </div>
      </main>
    );
  }
  if (completed) {
    return (
      <main
        className="min-h-screen px-6 py-10"
        style={{
          background: `radial-gradient(circle at top right, rgba(31,182,184,0.10), transparent 28%), linear-gradient(180deg, ${BRAND.bg} 0%, #eef7f8 100%)`,
          color: BRAND.text,
        }}
      >
        <div className="mx-auto max-w-6xl">
          <div
            className="rounded-[32px] p-8 text-white shadow-[0_18px_50px_rgba(11,31,59,0.16)]"
            style={{
              background: `linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.tealDark} 60%, ${BRAND.teal} 100%)`,
            }}
          >
            <p
              className="mb-3 inline-block rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.22em]"
              style={{ backgroundColor: "rgba(242,201,76,0.16)", color: BRAND.goldLight }}
            >
              HCITEQ™ Profile Complete
            </p>
            <h1 className="text-4xl font-bold"> {name ? `${name}, your results are in.` : "Your HCITEQ™ Executive Readiness Profile is ready."}
		</h1>
		<p className="mt-3 text-white/80 text-sm">
  		Confidential executive readiness assessment
		</p>
            <p className="mt-3 text-white/90">
              {isAnonymous
                ? "Completed anonymously"
                : `Results captured${name ? ` for ${name}` : ""}${organization ? ` at ${organization}` : ""}`}
            </p>
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-[0.9fr_1.1fr]">
            <div
              className="rounded-[28px] p-7 text-white"
              style={{
                background: `linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.tealDark} 100%)`,
                boxShadow: "0 16px 40px rgba(11,31,59,0.12)",
              }}
            >
              <p className="text-sm text-white/75">Overall Executive Readiness Score</p>
              <p className="mt-3 text-6xl font-bold" style={{ color: BRAND.goldLight }}>
                {overallScore}
              </p>
              <p className="mt-1 text-sm text-white/70">out of 100</p>
              <p className="mt-4 text-xl font-semibold">{getMaturity(overallScore)}</p>
              <p className="mt-4 max-w-xl text-sm leading-6 text-white/85">
                {getScoreMessage(overallScore)}
              </p>
            </div>
            <div
              className="rounded-[28px] bg-white p-7"
              style={{ border: `1px solid ${BRAND.border}` }}
            >
              <p className="text-sm font-semibold uppercase tracking-[0.18em]" style={{ color: BRAND.tealDark }}>
                Executive Readiness Summary
              </p>
              <p className="mt-4 text-base leading-7" style={{ color: BRAND.text }}>
                {getExecutiveSummary(sectionScores, overallScore)}
              </p>
              <div className="mt-5 grid grid-cols-2 gap-4">
                <div className="rounded-2xl p-4" style={{ border: `1px solid ${BRAND.border}` }}>
                  <p className="text-xs uppercase tracking-wide" style={{ color: BRAND.muted }}>
                    Questions
                  </p>
                  <p className="mt-2 text-3xl font-bold" style={{ color: BRAND.navy }}>
                    {answeredCount}
                  </p>
                </div>
                <div className="rounded-2xl p-4" style={{ border: `1px solid ${BRAND.border}` }}>
                  <p className="text-xs uppercase tracking-wide" style={{ color: BRAND.muted }}>
                    Domains
                  </p>
                  <p className="mt-2 text-3xl font-bold" style={{ color: BRAND.navy }}>
                    {sections.length}
                  </p>
                </div>
              </div>
            </div>
          </div>
<div
  className="mt-6 rounded-[28px] bg-white p-7 shadow-[0_12px_32px_rgba(11,31,59,0.08)]"
  style={{ border: `1px solid ${BRAND.border}` }}
>
  <h2 className="text-2xl font-semibold" style={{ color: BRAND.navy }}>
    Readiness Profile
  </h2>
  <p className="mt-2 text-sm" style={{ color: BRAND.muted }}>
    A visual view of your organization’s measured execution conditions across the HCITEQ™ framework.
  </p>
<div className="mt-2 h-[400px] w-full">
    <ResponsiveContainer width="100%" height="100%">
      <RadarChart data={sectionScores}>
        <PolarGrid stroke="#C7D2DA" />
        <PolarAngleAxis
  dataKey="title"
  tick={{
    fontSize: 13,
    fill: "#243B53",
  }}
/>
        <PolarRadiusAxis
          angle={90}
          domain={[0, 100]}
          tick={{ fontSize: 11 }}
        />
        <Radar
          name="Readiness"
          dataKey="score100"
          stroke={BRAND.tealDark}
          fill={BRAND.teal}
          fillOpacity={0.4}
	strokeWidth={2}
        />
      </RadarChart>
    </ResponsiveContainer>
  </div>
</div>
          <div
            className="mt-6 rounded-[28px] bg-white p-7 shadow-[0_12px_32px_rgba(11,31,59,0.08)]"
            style={{ border: `1px solid ${BRAND.border}` }}
          >
            <h2 className="text-2xl font-semibold" style={{ color: BRAND.navy }}>
              HCITEQ Organizational Readiness Profile™
            </h2>
            <div className="mt-5 space-y-4">
              {sectionScores.map((section) => (
                <div key={section.title}>
                  <div className="mb-2 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold" style={{ color: BRAND.navy }}>
                        {section.title}
                      </p>
                      <p className="text-sm" style={{ color: BRAND.tealDark }}>
                        {section.maturity}
                      </p>
                    </div>
                    <p className="text-xl font-bold" style={{ color: BRAND.navy }}>
                      {section.score100}
                    </p>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full" style={{ backgroundColor: "#d9e8eb" }}>
                    <div
                      className="h-3 rounded-full"
                      style={{
                        width: `${section.score100}%`,
                        background: `linear-gradient(90deg, ${BRAND.teal} 0%, ${BRAND.goldLight} 100%)`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div
            className="mt-6 rounded-[28px] bg-white p-7 shadow-[0_12px_32px_rgba(11,31,59,0.08)]"
            style={{ border: `1px solid ${BRAND.border}` }}
          >
            <h2 className="text-2xl font-semibold" style={{ color: BRAND.navy }}>
              Leadership Priorities
            </h2>
            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              {sectionRecommendations.map((section) => (
                <div
                  key={section.title}
                  className="rounded-[22px] p-5"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(212,166,58,0.07) 0%, rgba(31,182,184,0.05) 100%)",
                    border: `1px solid ${BRAND.border}`,
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-lg font-semibold" style={{ color: BRAND.navy }}>
                      {section.title}
                    </p>
                    <p className="rounded-full px-3 py-1 text-sm font-bold" style={{ backgroundColor: "#fff", color: BRAND.navy }}>
                      {section.score100}
                    </p>
                  </div>
                  <p className="mt-3 text-sm font-medium" style={{ color: BRAND.tealDark }}>
                    {section.recommendation.issue}
                  </p>
                  <p className="mt-2 text-sm leading-6" style={{ color: BRAND.text }}>
                    {section.recommendation.impact}
                  </p>
                  <div className="mt-4">
                    <p className="mb-2 text-sm font-semibold" style={{ color: BRAND.navy }}>
                      Executive actions
                    </p>
                    <ul className="space-y-2 pl-5 text-sm" style={{ color: BRAND.text }}>
                      {section.recommendation.actions.map((action) => (
                        <li key={action} className="list-disc">
                          {action}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={() => window.print()}
              className="rounded-2xl px-6 py-3 font-semibold text-white"
              style={{
                background: `linear-gradient(135deg, ${BRAND.gold} 0%, ${BRAND.goldLight} 100%)`,
              }}
            >
              Print Results
            </button>
            <button
              onClick={() => {
                setStarted(false);
                setCompleted(false);
                setCurrentSection(0);
                setAnswers({});
                setIsAnonymous(true);
                setEmail("");
                setName("");
                setOrganization("");
                setRole("");
              }}
              className="rounded-2xl px-6 py-3 font-semibold text-white"
              style={{
                background: `linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.tealDark} 100%)`,
              }}
            >
              Retake Assessment
            </button>
          </div>
        </div>
      </main>
    );
  }
  return (
    <main
      className="min-h-screen px-6 py-10"
      style={{
        background: `radial-gradient(circle at top right, rgba(31,182,184,0.10), transparent 28%), linear-gradient(180deg, ${BRAND.bg} 0%, #eef7f8 100%)`,
        color: BRAND.text,
      }}
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          <SectionStepper sections={sections} currentSection={currentSection} />
          <div
            className="rounded-[32px] bg-white p-6 shadow-[0_16px_42px_rgba(11,31,59,0.10)] sm:p-8"
            style={{ border: `1px solid ${BRAND.border}` }}
          >
            <div className="mb-6">
              <div className="mb-3 flex items-center justify-between text-sm" style={{ color: BRAND.navy }}>
                <span>
                  Section {currentSection + 1} of {sections.length}
                </span>
                <span>{progressPercent}% complete</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full" style={{ backgroundColor: "#d9e8eb" }}>
                <div
                  className="h-3 rounded-full transition-all"
                  style={{
                    width: `${progressPercent}%`,
                    background: `linear-gradient(90deg, ${BRAND.teal} 0%, ${BRAND.goldLight} 100%)`,
                    boxShadow: "0 0 12px rgba(31,182,184,0.25)",
                  }}
                />
              </div>
            </div>
            <div
              className="mb-8 rounded-[26px] p-6 text-white"
              style={{
                background: `linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.tealDark} 60%, ${BRAND.teal} 100%)`,
              }}
            >
              <p
                className="mb-2 inline-block rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em]"
                style={{ backgroundColor: "rgba(242,201,76,0.16)", color: BRAND.goldLight }}
              >
                HCITEQ™ Condition
              </p>
              <h1 className="text-3xl font-bold">{sections[currentSection]?.title}</h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-white/90 sm:text-base">
                {sections[currentSection]?.description}
              </p>
            </div>
            <div className="space-y-5">
              {currentQuestions.map((question, idx) => (
                <div
                  key={question.id}
                  className="rounded-[26px] p-6"
                  style={{
                    border: `1px solid ${BRAND.border}`,
                    background: "linear-gradient(180deg, #ffffff 0%, #fcfeff 100%)",
                  }}
                >
                  <div className="mb-4">
                    <p
                      className="inline-block rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide"
                      style={{ backgroundColor: "rgba(11,31,59,0.06)", color: BRAND.navy }}
                    >
                      Question {questionsBeforeCurrentSection + idx + 1} of {totalQuestions}
                    </p>
                    <h3 className="mt-3 text-lg font-semibold leading-7" style={{ color: BRAND.text }}>
                      {question.prompt}
                    </h3>
                  </div>
                  <div className="grid gap-3 md:grid-cols-5">
                    {likert.map((option) => {
                      const isSelected = answers[question.id] === option.value;
                      return (
                        <label
                          key={option.value}
                          className="cursor-pointer rounded-2xl p-3 text-center text-sm transition"
                          style={{
                            border: `1px solid ${isSelected ? BRAND.navy : BRAND.border}`,
                            background: isSelected
                              ? `linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.tealDark} 100%)`
                              : "#fff",
                            color: isSelected ? "#fff" : BRAND.text,
                            boxShadow: isSelected ? "0 0 18px rgba(11,31,59,0.14)" : "none",
                          }}
                        >
                          <input
                            type="radio"
                            name={`question-${question.id}`}
                            value={option.value}
                            checked={isSelected}
                            onChange={() => handleAnswer(question.id, option.value)}
                            className="sr-only"
                          />
                          <div
                            className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold"
                            style={{
                              backgroundColor: isSelected ? "rgba(242,201,76,0.18)" : "rgba(11,31,59,0.06)",
                              color: isSelected ? BRAND.goldLight : BRAND.navy,
                            }}
                          >
                            {option.value}
                          </div>
                          <div className="font-medium">{option.label}</div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div
              className="mt-8 flex flex-col gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between"
              style={{ borderColor: BRAND.border }}
            >
              <button
                onClick={prevSection}
                disabled={currentSection === 0}
                className="rounded-2xl px-6 py-3 font-semibold transition disabled:cursor-not-allowed disabled:opacity-40"
                style={{ border: `1px solid ${BRAND.border}`, color: BRAND.navy, backgroundColor: "#fff" }}
              >
                Back
              </button>
              <div className="text-sm" style={{ color: BRAND.muted }}>
                {currentSectionComplete
                  ? "All questions in this section are answered."
                  : "Answer all questions to continue."}
              </div>
              <button
                onClick={nextSection}
                disabled={!currentSectionComplete}
                className="rounded-2xl px-6 py-3 font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-40"
                style={{
                  background:
                    currentSection === sections.length - 1
                      ? `linear-gradient(135deg, ${BRAND.gold} 0%, ${BRAND.goldLight} 100%)`
                      : `linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.tealDark} 100%)`,
                  boxShadow:
                    currentSection === sections.length - 1
                      ? "0 0 20px rgba(212,166,58,0.24)"
                      : "0 0 16px rgba(11,31,59,0.12)",
                }}
              >
                {currentSection === sections.length - 1 ? "Finish Assessment" : "Next Section"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

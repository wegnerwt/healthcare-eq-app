// Recommendation content shown on the results screen ("Leadership
// Priorities"). Sourced from the shared training_modules table (via the
// section's module_slug) rather than a per-assessment map, so the same
// content that drives a user's persistent training profile is exactly
// what they see immediately after finishing an assessment — no drift
// between the two.

const FALLBACK_STRONG = {
  issue: "This domain appears relatively strong.",
  impact: "This strength can help stabilize execution when other domains experience pressure.",
  actions: [
    "Document the behaviors and practices that are working.",
    "Use this domain to support weaker areas of the assessment.",
    "Reassess periodically to ensure the strength holds under pressure.",
  ],
};

const FALLBACK_WEAK = {
  issue: "This domain may need attention.",
  impact: "Low scores in this domain can create friction that compounds as pressure increases.",
  actions: [
    "Review this domain with your leadership team.",
    "Identify specific recent examples that are driving the score.",
    "Reassess after implementing changes to track improvement.",
  ],
};

export function getSectionRecommendation(trainingModules, moduleSlug, score100) {
  if (score100 >= 70) return FALLBACK_STRONG;
  const module = trainingModules?.[moduleSlug];
  if (!module) return FALLBACK_WEAK;
  return {
    issue: module.issue,
    impact: module.impact,
    actions: module.actions,
  };
}

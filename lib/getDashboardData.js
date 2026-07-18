import { supabase } from "./supabase";

/**
 * Loads everything the /dashboard page needs for a signed-in user:
 *  - their training profile (user_module_progress, joined to the shared
 *    training_modules content so each card can show issue/impact/actions)
 *  - their assessment history (assessment_results, joined to assessments
 *    for a human-readable title)
 *
 * Both queries are scoped by RLS to the current user already; the
 * .eq("user_id", userId) filters are just to avoid over-fetching.
 */
export async function getDashboardData(userId) {
  const { data: progress, error: progressError } = await supabase
    .from("user_module_progress")
    .select(
      "id, module_slug, status, latest_score, reinforcement_count, first_triggered_at, last_reinforced_at, completed_at, training_modules(title, description, issue, impact, actions)"
    )
    .eq("user_id", userId)
    .order("latest_score", { ascending: true });

  if (progressError) {
    console.error("Failed to load training profile:", progressError);
  }

  const { data: results, error: resultsError } = await supabase
    .from("assessment_results")
    .select("id, assessment_id, overall_score, maturity, created_at, assessments(title)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (resultsError) {
    console.error("Failed to load assessment history:", resultsError);
  }

  return {
    modules: progress ?? [],
    results: results ?? [],
  };
}

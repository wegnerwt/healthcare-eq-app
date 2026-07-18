import { supabase } from "./supabase";
import { reinforceModuleProgress } from "./trainingModules";

/**
 * Call this right after a user signs in (magic link verified). It:
 *  1. Claims any past assessment_results rows whose stored email matches
 *     this user's verified auth email but have no user_id yet — this is
 *     how someone who took the assessment anonymously/with just an email
 *     ends up with an account, without ever having signed in mid-flow.
 *  2. Re-derives which domains scored low across every submission they
 *     now own, and builds/reinforces their training profile from all of
 *     it at once (module_slug is looked up fresh from assessment_sections
 *     rather than trusted from old stored data, so this works even for
 *     submissions made before module tracking existed).
 *
 * Returns the number of submissions claimed, for UI messaging.
 */
export async function claimSubmissionsForCurrentUser() {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return 0;

  // .select() here requires the SELECT policy to cover BOTH the rows
  // being matched *and* their post-update state — Postgres implicitly
  // ANDs the SELECT policy into every UPDATE's row-scan, not just into
  // RETURNING. The SELECT policy was widened specifically for this:
  // "auth.uid() = user_id OR (user_id IS NULL AND email = my verified
  // email)" — the second half is what makes the not-yet-claimed rows
  // reachable by this UPDATE at all.
  const { data: claimed, error: claimError } = await supabase
    .from("assessment_results")
    .update({ user_id: user.id })
    .eq("email", user.email)
    .is("user_id", null)
    .select("id");

  if (claimError) {
    console.error("Failed to claim past submissions:", claimError);
  }
  const count = claimed?.length ?? 0;

  const { data: submissions, error: fetchError } = await supabase
    .from("assessment_results")
    .select("assessment_id, section_scores")
    .eq("user_id", user.id);

  if (fetchError) {
    console.error("Failed to load submissions for training profile:", fetchError);
    return count ?? 0;
  }

  const moduleCache = {}; // assessment_id (slug) -> { title -> module_slug }

  for (const submission of submissions ?? []) {
    let moduleByTitle = moduleCache[submission.assessment_id];

    if (!moduleByTitle) {
      const { data: assessment } = await supabase
        .from("assessments")
        .select("id")
        .eq("slug", submission.assessment_id)
        .maybeSingle();

      if (!assessment) continue;

      const { data: sections } = await supabase
        .from("assessment_sections")
        .select("title, module_slug")
        .eq("assessment_id", assessment.id);

      moduleByTitle = Object.fromEntries(
        (sections ?? []).map((s) => [s.title, s.module_slug])
      );
      moduleCache[submission.assessment_id] = moduleByTitle;
    }

    for (const section of submission.section_scores ?? []) {
      const moduleSlug = section.moduleSlug ?? moduleByTitle[section.title];
      if (section.score100 < 70 && moduleSlug) {
        await reinforceModuleProgress(user.id, moduleSlug, section.score100);
      }
    }
  }

  return count ?? 0;
}

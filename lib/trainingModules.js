import { supabase } from "./supabase";

/**
 * Loads all training modules, keyed by slug, so any assessment section can
 * look up its recommendation content via section.moduleSlug. One fetch
 * covers every assessment — modules are shared, not duplicated per
 * assessment.
 */
export async function getTrainingModulesMap() {
  const { data, error } = await supabase
    .from("training_modules")
    .select("slug, title, description, issue, impact, actions");

  if (error) {
    console.error("Failed to load training modules:", error);
    return {};
  }

  return Object.fromEntries(data.map((module) => [module.slug, module]));
}

/**
 * Records that a signed-in user scored low on a section feeding this
 * module. If the module is already in their training profile — from this
 * assessment or a different one — it's reinforced (count incremented,
 * latest score updated) instead of creating a duplicate row. That's what
 * lets multiple assessments build the same training profile over time.
 */
export async function reinforceModuleProgress(userId, moduleSlug, score100) {
  if (!userId || !moduleSlug) return;

  const { data: existing, error: fetchError } = await supabase
    .from("user_module_progress")
    .select("id, reinforcement_count")
    .eq("user_id", userId)
    .eq("module_slug", moduleSlug)
    .maybeSingle();

  if (fetchError) {
    console.error("Failed to check existing training progress:", fetchError);
    return;
  }

  if (existing) {
    const { error } = await supabase
      .from("user_module_progress")
      .update({
        latest_score: score100,
        reinforcement_count: existing.reinforcement_count + 1,
        last_reinforced_at: new Date().toISOString(),
      })
      .eq("id", existing.id);
    if (error) console.error("Failed to reinforce training progress:", error);
  } else {
    const { error } = await supabase.from("user_module_progress").insert([
      {
        user_id: userId,
        module_slug: moduleSlug,
        latest_score: score100,
      },
    ]);
    if (error) console.error("Failed to create training progress:", error);
  }
}
